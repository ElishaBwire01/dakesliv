import { Injectable } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

/**
 * Sends transactional email over plain SMTP, so it works with any provider
 * (Resend, Brevo, SendGrid, Postmark, Amazon SES, Zoho, Google Workspace...)
 * just by changing the SMTP_* values in .env — no provider-specific SDK.
 *
 * It can deliver TO any mailbox (iCloud, Gmail, Outlook...) — SMTP_* is
 * about who sends, not who receives.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  // Lazily created for the same reason the payment/Odoo clients are: missing
  // config should fail the one request that needs it, not crash app startup.
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      throw new Error('Email isn\'t configured — set SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM in .env.');
    }
    if (!this.transporter) {
      const port = Number(SMTP_PORT) || 587;
      this.transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465, // 465 = implicit TLS; 587 upgrades via STARTTLS
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      });
    }
    return this.transporter;
  }

  async sendOtp(to: string, code: string): Promise<void> {
    const from = process.env.MAIL_FROM || process.env.SMTP_USER;
    await this.getTransporter().sendMail({
      from,
      to,
      subject: `${code} is your DAKESLIV verification code`,
      text: `Your DAKESLIV verification code is ${code}.\n\nIt expires in 5 minutes. If you didn't ask for this, you can ignore this email.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
          <p style="margin:0 0 12px">Your DAKESLIV verification code is:</p>
          <p style="font-size:32px;letter-spacing:6px;font-weight:bold;margin:0 0 16px">${code}</p>
          <p style="color:#666;font-size:13px;margin:0">It expires in 5 minutes. If you didn't ask for this, you can ignore this email.</p>
        </div>`,
    });
  }

  async sendBookingConfirmation(opts: {
    to: string;
    customerName: string;
    serviceName: string;
    scheduledAt: Date;
    address: string;
    zoneName: string | null;
    amount: string;
    travelFee: string;
  }): Promise<void> {
    const transporter = this.getTransporterSafe();
    if (!transporter) {
      this.logger.warn(
        `[Email skipped] SMTP not configured. Would have sent booking confirmation to ${opts.to}.`,
      );
      return;
    }
    const total = (parseFloat(opts.amount) + parseFloat(opts.travelFee)).toFixed(2);
    const when = opts.scheduledAt.toLocaleString('en-KE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'no-reply@dakesliv.com',
        to: opts.to,
        subject: 'Your DAKESLIV booking is confirmed ✅',
        text: `Hi ${opts.customerName},

Your booking is confirmed.

📅 ${when}
📍 ${opts.address}${opts.zoneName ? ` (${opts.zoneName})` : ''}
💼 ${opts.serviceName}
💰 Total: KES ${total} (service KES ${opts.amount} + travel KES ${opts.travelFee})

A tax invoice will follow once eTIMS transmission completes.

See you soon!
— DAKESLIV`,
      });
      this.logger.log(`Booking confirmation email sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Email send failed: ${(err as Error).message}`);
    }
  }

  async sendServicingReminder(opts: {
    to: string;
    items: { name: string; nextServiceAt: Date | null; daysUntil: number | null }[];
  }): Promise<void> {
    const transporter = this.getTransporterSafe();
    if (!transporter) {
      this.logger.warn(
        `[Email skipped] SMTP not configured. Would have sent servicing reminder to ${opts.to}.`,
      );
      return;
    }
    const lines = opts.items
      .map(
        (i) =>
          `• ${i.name} — ${
            i.daysUntil === null
              ? 'no schedule'
              : i.daysUntil < 0
              ? `OVERDUE by ${Math.abs(i.daysUntil)} days`
              : `due in ${i.daysUntil} days`
          }`,
      )
      .join('\n');
    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'no-reply@dakesliv.com',
        to: opts.to,
        subject: 'DAKESLIV equipment servicing due',
        text: `Equipment servicing reminder (PDF §7.3 — every 2 weeks):\n\n${lines}\n\nMark serviced at /admin/equipment`,
      });
      this.logger.log(`Servicing reminder sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Email send failed: ${(err as Error).message}`);
    }
  }

  private getTransporterSafe(): any {
    try {
      return this.getTransporter();
    } catch {
      return null;
    }
  }
  /**
   * "Booking created — complete your payment" reminder.
   * Fires when an online booking is created but not yet paid.
   */
  async sendBookingCreated(opts: {
    to: string;
    customerName: string;
    serviceName: string;
    scheduledAt: Date;
    address: string;
    zoneName: string | null;
    amount: string;
    travelFee: string;
  }): Promise<void> {
    const transporter = this.getTransporterSafe();
    if (!transporter) {
      this.logger.warn(
        `[Email skipped] SMTP not configured. Would have sent booking-created email to ${opts.to}.`,
      );
      return;
    }
    const total = (parseFloat(opts.amount) + parseFloat(opts.travelFee)).toFixed(2);
    const when = opts.scheduledAt.toLocaleString('en-KE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'no-reply@dakesliv.com',
        to: opts.to,
        subject: 'Complete your DAKESLIV booking — payment pending',
        text: `Hi ${opts.customerName},

Thanks for booking with DAKESLIV. Your slot is reserved but payment is still pending.

📅 ${when}
📍 ${opts.address}${opts.zoneName ? ` (${opts.zoneName})` : ''}
💼 ${opts.serviceName}
💰 Total: KES ${total} (service KES ${opts.amount} + travel KES ${opts.travelFee})

Complete payment to confirm your booking:
${process.env.WEB_URL || 'http://localhost:3000'}/pay

If you've already paid, you can ignore this message.

— DAKESLIV`,
      });
      this.logger.log(`Booking-created email sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Booking-created email failed: ${(err as Error).message}`);
    }
  }

  /**
   * Payment receipt — send to walk-in or online customer after confirmation.
   * Used when the customer paid in cash (walk-in) or via M-Pesa.
   */
  async sendPaymentReceipt(opts: {
    to: string;
    customerName: string;
    serviceName: string;
    amount: string;
    travelFee: string;
    method: string;
    vatAmount: string;
    foundationAmount: string;
  }): Promise<void> {
    const transporter = this.getTransporterSafe();
    if (!transporter) {
      this.logger.warn(
        `[Email skipped] SMTP not configured. Would have sent receipt to ${opts.to}.`,
      );
      return;
    }
    const total = (parseFloat(opts.amount) + parseFloat(opts.travelFee)).toFixed(2);
    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'no-reply@dakesliv.com',
        to: opts.to,
        subject: 'DAKESLIV payment receipt',
        text: `Hi ${opts.customerName},

We've received your payment.

💼 ${opts.serviceName}
💰 Amount paid: KES ${total}
   - Service: KES ${opts.amount}
   - Travel: KES ${opts.travelFee}
🧾 VAT (16%): KES ${opts.vatAmount}
❤️ Foundation contribution: KES ${opts.foundationAmount}
💳 Method: ${opts.method.toUpperCase()}

A tax invoice will be sent once transmitted to KRA.

Thank you for choosing DAKESLIV.

— DAKESLIV`,
      });
      this.logger.log(`Payment receipt sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Receipt email failed: ${(err as Error).message}`);
    }
  }}
