import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';

// Brand palette — matches dakesliv-web CSS variables
const BRAND = {
  ink: '#0E0E0C',          // near-black background
  panel: '#1A1A16',        // slightly lighter panel
  cream: '#F5F0E6',        // light text
  creamDim: '#B8B0A0',     // dim text
  gold: '#C9A227',         // primary gold
  goldBright: '#E5C158',   // bright gold
  goldDim: '#8F7434',      // dim gold
  paper: '#F5F0E6',        // light background
  charcoal: '#1A1A16',     // dark text on light
  charcoalDim: '#5A5550',  // dim text on light
  line: '#D6CFC0',         // border line
  red: '#A42828',
  green: '#1A6B3A',
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      throw new Error('SMTP credentials not configured.');
    }
    if (!this.transporter) {
      this.transporter = createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT ?? 587),
        secure: Number(SMTP_PORT) === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      });
    }
    return this.transporter;
  }

  private getTransporterSafe(): Transporter | null {
    try { return this.getTransporter(); } catch { return null; }
  }

  // ============================================================
  //  SHARED LAYOUT — DAKESLIV branded HTML email wrapper
  // ============================================================
  private layout(opts: {
    preheader: string;
    eyebrow: string;
    title: string;
    body: string;        // inner HTML
    cta?: { label: string; url: string };
    footer?: string;
  }): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${opts.title}</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100%; background: ${BRAND.ink}; }
    @media only screen and (max-width: 620px) {
      .container { width: 100% !important; }
      .px { padding-left: 20px !important; padding-right: 20px !important; }
      .h1 { font-size: 26px !important; line-height: 32px !important; }
      .code { font-size: 28px !important; letter-spacing: 6px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.ink};">
  <!-- Preheader (hidden) -->
  <div style="display:none;font-size:1px;color:${BRAND.ink};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
    ${opts.preheader}
  </div>

  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.ink};">
    <tr>
      <td align="center" style="padding:40px 12px;">

        <!-- Container -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" class="container" style="width:600px;max-width:600px;background:${BRAND.ink};">

          <!-- Top bar -->
          <tr>
            <td style="padding:8px 0 0 0;" class="px">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="left" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:0.25em;color:${BRAND.gold};text-transform:uppercase;font-weight:bold;padding-bottom:16px;">
                    DAKESLIV
                  </td>
                  <td align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:0.15em;color:${BRAND.goldDim};text-transform:uppercase;">
                    Group Ltd
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Gold rule -->
          <tr><td style="height:1px;background:${BRAND.goldDim};opacity:0.4;line-height:1px;font-size:1px;">&nbsp;</td></tr>

          <!-- Eyebrow -->
          <tr>
            <td class="px" style="padding:32px 40px 0 40px;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:0.3em;color:${BRAND.gold};text-transform:uppercase;font-weight:bold;">
                ${opts.eyebrow}
              </p>
            </td>
          </tr>

          <!-- Title -->
          <tr>
            <td class="px" style="padding:12px 40px 0 40px;">
              <h1 class="h1" style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:40px;color:${BRAND.cream};font-weight:normal;">
                ${opts.title}
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="px" style="padding:24px 40px 0 40px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:${BRAND.cream};">
              ${opts.body}
            </td>
          </tr>

          ${opts.cta ? `
          <!-- CTA -->
          <tr>
            <td class="px" align="left" style="padding:28px 40px 0 40px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="border-radius:2px;background:${BRAND.gold};">
                    <a href="${opts.cta.url}" target="_blank"
                       style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:bold;letter-spacing:0.15em;text-transform:uppercase;color:${BRAND.ink};text-decoration:none;border-radius:2px;">
                      ${opts.cta.label}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ` : ''}

          <!-- Divider -->
          <tr>
            <td class="px" style="padding:40px 40px 0 40px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr><td style="height:1px;background:${BRAND.goldDim};opacity:0.3;line-height:1px;font-size:1px;">&nbsp;</td></tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="px" style="padding:24px 40px 40px 40px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:18px;color:${BRAND.creamDim};">
              ${opts.footer ?? `
              <p style="margin:0;letter-spacing:0.05em;">
                One trusted account. Excellence in service, innovation in business, impact in communities.
              </p>
              <p style="margin:10px 0 0 0;color:${BRAND.goldDim};letter-spacing:0.1em;">
                All prices in KES &middot; Tax invoices issued via eTIMS
              </p>
              <p style="margin:14px 0 0 0;color:${BRAND.creamDim};">
                &copy; ${new Date().getFullYear()} DAKESLIV Group Ltd. Nairobi &middot; Mombasa &middot; Kenya
              </p>
              `}
            </td>
          </tr>

        </table>
        <!-- /Container -->

        <p style="margin:20px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:0.15em;color:${BRAND.goldDim};text-transform:uppercase;">
          DAKESLIV Group Ltd &middot; Sent with care
        </p>

      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // ============================================================
  //  OTP — email verification code
  // ============================================================
  async sendOtp(to: string, code: string): Promise<void> {
    const transporter = this.getTransporterSafe();
    if (!transporter) {
      this.logger.warn(`[Email skipped] SMTP not configured. OTP for ${to}: ${code}`);
      return;
    }

    const html = this.layout({
      preheader: `Your DAKESLIV verification code is ${code}. Valid for 5 minutes.`,
      eyebrow: 'Sign in',
      title: 'Your verification code',
      body: `
        <p style="margin:0 0 20px 0;">
          Enter this 6-digit code to complete signing in to DAKESLIV:
        </p>
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:20px 0;">
          <tr>
            <td align="center" style="background:${BRAND.panel};border:1px solid ${BRAND.goldDim};border-radius:4px;padding:24px 12px;">
              <p class="code" style="margin:0;font-family:'Courier New',Courier,monospace;font-size:38px;font-weight:bold;letter-spacing:10px;color:${BRAND.goldBright};">
                ${code}
              </p>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 12px 0;color:${BRAND.creamDim};font-size:13px;">
          This code is valid for <strong style="color:${BRAND.cream};">5 minutes</strong>. Do not share it with anyone.
        </p>
        <p style="margin:0;color:${BRAND.creamDim};font-size:13px;">
          If you didn&rsquo;t request this code, you can safely ignore this email.
        </p>
      `,
      footer: `
        <p style="margin:0;letter-spacing:0.05em;">
          For your security, DAKESLIV will never ask for your password or code by phone or SMS.
        </p>
        <p style="margin:14px 0 0 0;color:${BRAND.creamDim};">
          &copy; ${new Date().getFullYear()} DAKESLIV Group Ltd. Nairobi &middot; Mombasa &middot; Kenya
        </p>
      `,
    });

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'DAKESLIV <no-reply@dakesliv.com>',
        to,
        subject: `Your DAKESLIV verification code: ${code}`,
        text: `Your DAKESLIV verification code is ${code}. Valid for 5 minutes. Do not share it with anyone.`,
        html,
      });
      this.logger.log(`OTP email sent to ${to}`);
    } catch (err) {
      this.logger.warn(`OTP email failed: ${(err as Error).message}`);
      throw err;
    }
  }

  // ============================================================
  //  BOOKING CREATED — payment pending reminder
  // ============================================================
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
      this.logger.warn(`[Email skipped] SMTP not configured. Would have sent booking-created email to ${opts.to}.`);
      return;
    }

    const total = (parseFloat(opts.amount) + parseFloat(opts.travelFee)).toFixed(2);
    const when = opts.scheduledAt.toLocaleString('en-KE', { dateStyle: 'full', timeStyle: 'short' });
    const payUrl = `${process.env.WEB_URL || 'http://localhost:3000'}/pay`;

    const html = this.layout({
      preheader: `Your DAKESLIV booking is reserved — complete payment to confirm.`,
      eyebrow: 'Booking received',
      title: 'Your slot is reserved',
      body: `
        <p style="margin:0 0 20px 0;">
          Hi ${opts.customerName}, thanks for booking with DAKESLIV. Your slot is reserved but <strong>payment is still pending</strong>.
        </p>

        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.panel};border:1px solid ${BRAND.goldDim};border-radius:4px;margin:24px 0;">
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 6px 0;font-size:10px;letter-spacing:0.25em;color:${BRAND.gold};text-transform:uppercase;font-weight:bold;">Service</p>
              <p style="margin:0 0 18px 0;font-family:Georgia,serif;font-size:20px;color:${BRAND.cream};">${opts.serviceName}</p>

              <p style="margin:0 0 4px 0;font-size:10px;letter-spacing:0.2em;color:${BRAND.goldDim};text-transform:uppercase;">When</p>
              <p style="margin:0 0 16px 0;color:${BRAND.cream};">${when}</p>

              <p style="margin:0 0 4px 0;font-size:10px;letter-spacing:0.2em;color:${BRAND.goldDim};text-transform:uppercase;">Where</p>
              <p style="margin:0 0 18px 0;color:${BRAND.cream};">${opts.address}${opts.zoneName ? ` <span style="color:${BRAND.creamDim};">&middot; ${opts.zoneName}</span>` : ''}</p>

              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr><td style="height:1px;background:${BRAND.goldDim};opacity:0.3;line-height:1px;font-size:1px;">&nbsp;</td></tr>
              </table>

              <p style="margin:14px 0 4px 0;font-size:13px;color:${BRAND.creamDim};">
                Service <span style="float:right;color:${BRAND.cream};">KES ${parseFloat(opts.amount).toLocaleString('en-KE')}</span>
              </p>
              <p style="margin:0 0 12px 0;font-size:13px;color:${BRAND.creamDim};">
                Travel <span style="float:right;color:${BRAND.cream};">KES ${parseFloat(opts.travelFee).toLocaleString('en-KE')}</span>
              </p>
              <p style="margin:0;font-family:Georgia,serif;font-size:22px;color:${BRAND.goldBright};">
                Total <span style="float:right;">KES ${parseFloat(total).toLocaleString('en-KE')}</span>
              </p>
            </td>
          </tr>
        </table>

        <p style="margin:0 0 12px 0;color:${BRAND.creamDim};font-size:13px;">
          Complete payment within 24 hours to confirm your booking. If you&rsquo;ve already paid, you can ignore this message.
        </p>
      `,
      cta: { label: 'Complete payment', url: payUrl },
    });

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'DAKESLIV <no-reply@dakesliv.com>',
        to: opts.to,
        subject: 'Complete your DAKESLIV booking — payment pending',
        text: `Hi ${opts.customerName}, your ${opts.serviceName} is reserved for ${when} at ${opts.address}. Total: KES ${total}. Complete payment: ${payUrl}`,
        html,
      });
      this.logger.log(`Booking-created email sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Booking-created email failed: ${(err as Error).message}`);
    }
  }

  // ============================================================
  //  BOOKING CONFIRMED — confirmation + receipt
  // ============================================================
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
      this.logger.warn(`[Email skipped] SMTP not configured. Would have sent booking confirmation to ${opts.to}.`);
      return;
    }

    const total = (parseFloat(opts.amount) + parseFloat(opts.travelFee)).toFixed(2);
    const when = opts.scheduledAt.toLocaleString('en-KE', { dateStyle: 'full', timeStyle: 'short' });

    const html = this.layout({
      preheader: `Your ${opts.serviceName} is confirmed for ${when}.`,
      eyebrow: 'Booking confirmed',
      title: 'You&rsquo;re all set.',
      body: `
        <p style="margin:0 0 20px 0;">
          Hi ${opts.customerName}, your DAKESLIV booking is confirmed. Our team will arrive at the time below.
        </p>

        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.panel};border:1px solid ${BRAND.goldDim};border-radius:4px;margin:24px 0;">
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 6px 0;font-size:10px;letter-spacing:0.25em;color:${BRAND.gold};text-transform:uppercase;font-weight:bold;">Service</p>
              <p style="margin:0 0 18px 0;font-family:Georgia,serif;font-size:20px;color:${BRAND.cream};">${opts.serviceName}</p>

              <p style="margin:0 0 4px 0;font-size:10px;letter-spacing:0.2em;color:${BRAND.goldDim};text-transform:uppercase;">When</p>
              <p style="margin:0 0 16px 0;color:${BRAND.cream};">${when}</p>

              <p style="margin:0 0 4px 0;font-size:10px;letter-spacing:0.2em;color:${BRAND.goldDim};text-transform:uppercase;">Where</p>
              <p style="margin:0 0 18px 0;color:${BRAND.cream};">${opts.address}${opts.zoneName ? ` <span style="color:${BRAND.creamDim};">&middot; ${opts.zoneName}</span>` : ''}</p>

              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr><td style="height:1px;background:${BRAND.goldDim};opacity:0.3;line-height:1px;font-size:1px;">&nbsp;</td></tr>
              </table>

              <p style="margin:14px 0 4px 0;font-size:13px;color:${BRAND.creamDim};">
                Service <span style="float:right;color:${BRAND.cream};">KES ${parseFloat(opts.amount).toLocaleString('en-KE')}</span>
              </p>
              <p style="margin:0 0 12px 0;font-size:13px;color:${BRAND.creamDim};">
                Travel <span style="float:right;color:${BRAND.cream};">KES ${parseFloat(opts.travelFee).toLocaleString('en-KE')}</span>
              </p>
              <p style="margin:0;font-family:Georgia,serif;font-size:22px;color:${BRAND.goldBright};">
                Paid <span style="float:right;">KES ${parseFloat(total).toLocaleString('en-KE')}</span>
              </p>
            </td>
          </tr>
        </table>

        <p style="margin:0 0 12px 0;color:${BRAND.creamDim};font-size:13px;">
          Your KRA-compliant tax invoice has been issued and a copy will follow once transmitted via eTIMS.
        </p>
        <p style="margin:0;color:${BRAND.creamDim};font-size:13px;">
          Need to reschedule? Reply to this email at least 24 hours before your appointment.
        </p>
      `,
    });

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'DAKESLIV <no-reply@dakesliv.com>',
        to: opts.to,
        subject: 'Your DAKESLIV booking is confirmed',
        text: `Hi ${opts.customerName}, your ${opts.serviceName} is confirmed for ${when} at ${opts.address}. Total paid: KES ${total}.`,
        html,
      });
      this.logger.log(`Booking confirmation email sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Confirmation email failed: ${(err as Error).message}`);
    }
  }

  // ============================================================
  //  PAYMENT RECEIPT — with VAT + foundation contribution
  // ============================================================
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
      this.logger.warn(`[Email skipped] SMTP not configured. Would have sent receipt to ${opts.to}.`);
      return;
    }

    const total = (parseFloat(opts.amount) + parseFloat(opts.travelFee)).toFixed(2);

    const html = this.layout({
      preheader: `Payment received — KES ${parseFloat(total).toLocaleString('en-KE')} via ${opts.method.toUpperCase()}.`,
      eyebrow: 'Payment received',
      title: 'Thank you.',
      body: `
        <p style="margin:0 0 20px 0;">
          Hi ${opts.customerName}, we&rsquo;ve received your payment. Here&rsquo;s your receipt.
        </p>

        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.panel};border:1px solid ${BRAND.goldDim};border-radius:4px;margin:24px 0;">
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 18px 0;font-family:Georgia,serif;font-size:20px;color:${BRAND.cream};">${opts.serviceName}</p>

              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size:13px;">
                <tr>
                  <td style="padding:6px 0;color:${BRAND.creamDim};">Service</td>
                  <td align="right" style="padding:6px 0;color:${BRAND.cream};">KES ${parseFloat(opts.amount).toLocaleString('en-KE')}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:${BRAND.creamDim};">Travel</td>
                  <td align="right" style="padding:6px 0;color:${BRAND.cream};">KES ${parseFloat(opts.travelFee).toLocaleString('en-KE')}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px 0;border-top:1px solid ${BRAND.goldDim};color:${BRAND.creamDim};">Total paid</td>
                  <td align="right" style="padding:10px 0 6px 0;border-top:1px solid ${BRAND.goldDim};font-family:Georgia,serif;font-size:20px;color:${BRAND.goldBright};">KES ${parseFloat(total).toLocaleString('en-KE')}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:${BRAND.creamDim};">Payment method</td>
                  <td align="right" style="padding:6px 0;color:${BRAND.cream};text-transform:uppercase;letter-spacing:0.05em;">${opts.method}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:${BRAND.creamDim};">VAT (16%, included)</td>
                  <td align="right" style="padding:6px 0;color:${BRAND.cream};">KES ${parseFloat(opts.vatAmount).toLocaleString('en-KE')}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.panel};border-left:3px solid ${BRAND.gold};border-radius:4px;margin:24px 0;">
          <tr>
            <td style="padding:18px 20px;">
              <p style="margin:0 0 4px 0;font-size:10px;letter-spacing:0.2em;color:${BRAND.gold};text-transform:uppercase;font-weight:bold;">DAKESLIV Foundation</p>
              <p style="margin:0;color:${BRAND.cream};font-size:14px;">
                <strong>KES ${parseFloat(opts.foundationAmount).toLocaleString('en-KE')}</strong> of this payment goes to scholarships for talented children across Kenya.
              </p>
              <p style="margin:8px 0 0 0;color:${BRAND.creamDim};font-size:12px;">
                Thank you for being part of the mission.
              </p>
            </td>
          </tr>
        </table>

        <p style="margin:0;color:${BRAND.creamDim};font-size:13px;">
          Your KRA-compliant tax invoice has been issued and will be sent separately once transmitted to eTIMS.
        </p>
      `,
    });

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'DAKESLIV <no-reply@dakesliv.com>',
        to: opts.to,
        subject: `DAKESLIV payment receipt — KES ${parseFloat(total).toLocaleString('en-KE')}`,
        text: `Hi ${opts.customerName}, we received KES ${total} for ${opts.serviceName} via ${opts.method}. VAT: KES ${opts.vatAmount}. Foundation contribution: KES ${opts.foundationAmount}.`,
        html,
      });
      this.logger.log(`Payment receipt sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Receipt email failed: ${(err as Error).message}`);
    }
  }

  // ============================================================
  //  SERVICING REMINDER — owner alert
  // ============================================================
  async sendServicingReminder(opts: {
    to: string;
    items: { name: string; nextServiceAt: Date | null; daysUntil: number | null }[];
  }): Promise<void> {
    const transporter = this.getTransporterSafe();
    if (!transporter) {
      this.logger.warn(`[Email skipped] SMTP not configured. Would have sent servicing reminder to ${opts.to}.`);
      return;
    }

    const rows = opts.items
      .map((i) => {
        const status = i.daysUntil === null
          ? '<span style="color:#B8B0A0;">Not scheduled</span>'
          : i.daysUntil < 0
          ? `<strong style="color:#D97757;">OVERDUE by ${Math.abs(i.daysUntil)} days</strong>`
          : `Due in ${i.daysUntil} days`;
        return `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid ${BRAND.goldDim};color:${BRAND.cream};">${i.name}</td>
            <td align="right" style="padding:10px 0;border-bottom:1px solid ${BRAND.goldDim};">${status}</td>
          </tr>
        `;
      })
      .join('');

    const html = this.layout({
      preheader: `${opts.items.length} equipment item(s) need servicing.`,
      eyebrow: 'Operations alert',
      title: 'Equipment servicing due',
      body: `
        <p style="margin:0 0 20px 0;">
          The following equipment is due or overdue for servicing:
        </p>
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.panel};border:1px solid ${BRAND.goldDim};border-radius:4px;padding:8px 20px;">
          ${rows}
        </table>
        <p style="margin:20px 0 0 0;color:${BRAND.creamDim};font-size:13px;">
          Please mark each item as serviced once complete.
        </p>
      `,
      cta: { label: 'Open equipment tracker', url: `${process.env.WEB_URL || 'http://localhost:3000'}/admin/equipment` },
    });

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || 'DAKESLIV <no-reply@dakesliv.com>',
        to: opts.to,
        subject: `DAKESLIV equipment servicing — ${opts.items.length} item(s) due`,
        text: `Equipment servicing reminder:\n\n${opts.items.map((i) => `- ${i.name}: ${i.daysUntil === null ? 'not scheduled' : i.daysUntil < 0 ? `OVERDUE by ${Math.abs(i.daysUntil)} days` : `due in ${i.daysUntil} days`}`).join('\n')}`,
        html,
      });
      this.logger.log(`Servicing reminder sent to ${opts.to}`);
    } catch (err) {
      this.logger.warn(`Servicing reminder failed: ${(err as Error).message}`);
    }
  }
}