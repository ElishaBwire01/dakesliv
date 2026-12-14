import { BadGatewayException, BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import IntaSend from 'intasend-node';
import { Payment, PaymentStatus, PaymentMethod } from './payment.entity';
import { InvoicingService } from '../invoicing/invoicing.service';
import { FoundationService } from '../foundation/foundation.service';
import { Booking, BookingStatus } from '../bookings/booking.entity';
import { BookingsService } from '../bookings/bookings.service';
import { MailService } from '../auth/mail.service';

const FOUNDATION_PERCENTAGE = 0.03; // 3% â€” confirm the real figure with the client

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  // Lazily created â€” see getClient(). Same reasoning as MailService's
  // SMTP transporter: creating this eagerly would risk crashing the
  // whole app on startup if the IntaSend keys are missing or wrong, rather
  // than failing just the one payment attempt that needs them.
  private client: IntaSend | null = null;

  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    private readonly invoicing: InvoicingService,
    private readonly foundation: FoundationService,
    private readonly bookings: BookingsService,
    private readonly mail: MailService,
  ) {}

  private getClient(): IntaSend {
    const { INTASEND_PUBLISHABLE_KEY, INTASEND_SECRET_KEY } = process.env;
    if (!INTASEND_PUBLISHABLE_KEY || !INTASEND_SECRET_KEY) {
      throw new Error(
        "IntaSend isn't configured â€” set INTASEND_PUBLISHABLE_KEY and INTASEND_SECRET_KEY in .env.",
      );
    }
    if (!this.client) {
      // Third argument is "test mode" â€” true outside production so nobody
      // accidentally takes real M-Pesa payments from a dev machine.
      this.client = new IntaSend(
        INTASEND_PUBLISHABLE_KEY,
        INTASEND_SECRET_KEY,
        process.env.NODE_ENV !== 'production',
      );
    }
    return this.client;
  }

  /**
   * Starts a payment for a booking.
   *  - CASH is confirmed immediately (front-desk/admin panel only â€” see
   *    PaymentsController, which rejects CASH on the customer-facing route).
   *  - MPESA triggers a real STK Push via IntaSend: the customer gets a
   *    prompt on their phone, and IntaSend calls our webhook
   *    (POST /payments/webhook/intasend) once they approve or decline it â€”
   *    see confirm() below for what happens next.
   *  - CARD isn't wired up yet (see the TODO below).
   */
  async initiate(booking: Booking, amount: string, method: PaymentMethod, phone?: string): Promise<Payment> {
    // Resolve the M-Pesa number BEFORE creating a payment record, so a
    // missing number is a clean 400 rather than a stray FAILED payment.
    const mpesaPhone = phone ?? booking.user.phone ?? undefined;
    if (method === PaymentMethod.MPESA && !mpesaPhone) {
      throw new BadRequestException('A phone number is needed to pay with M-Pesa.');
    }

    const payment = this.payments.create({
      booking,
      amount,
      method,
      status: PaymentStatus.PENDING,
    });
    const saved = await this.payments.save(payment);

    if (method === PaymentMethod.CASH) {
      return this.confirm(saved.id);
    }

    if (method === PaymentMethod.MPESA) {
      try {
        const [firstName, ...rest] = (booking.user.name || 'Dakesliv Customer').split(' ');
        const response = await this.getClient().collection().mpesaStkPush({
          first_name: firstName,
          last_name: rest.join(' ') || 'Customer',
          email: booking.user.email || undefined,
          amount: Number(amount),
          phone_number: mpesaPhone!.replace('+', ''),
          // api_ref round-trips through IntaSend's webhook payload, letting
          // us match the callback back to this exact payment record.
          api_ref: saved.id,
        });
        // Store IntaSend's own invoice id for reconciliation against their
        // dashboard/statements â€” previously this field existed on the
        // entity but was never actually populated.
        const invoiceId = response?.invoice?.invoice_id;
        if (invoiceId) {
          saved.providerRef = invoiceId;
          await this.payments.save(saved);
        }
      } catch (err) {
        this.logger.error(`M-Pesa STK push failed for payment ${saved.id}`, err);
        saved.status = PaymentStatus.FAILED;
        await this.payments.save(saved);
        throw new BadGatewayException(
          'Could not start the M-Pesa payment. Please check the number and try again.',
        );
      }
      return saved; // stays PENDING until the webhook confirms it
    }

    if (method === PaymentMethod.CARD) {
      // TODO: implement IntaSend's Checkout Link API for card payments â€”
      // different flow (redirect-based) from the STK Push above.
      throw new Error('Card payments are not wired up yet â€” use M-Pesa or cash for now.');
    }

    return saved;
  }

  /**
   * Called once a payment provider (M-Pesa aggregator webhook, card gateway,
   * or a front-desk cash entry) confirms money has actually been received.
   *
   * This is the single point where the compliance chain fires:
   *   payment confirmed -> invoice created & queued for eTIMS -> foundation
   *   allocation recorded. Keeping this in one place means an online booking
   *   and an office walk-in booking go through identical compliance steps.
   */
  async confirm(paymentId: string): Promise<Payment> {
    const payment = await this.payments.findOneByOrFail({ id: paymentId });
    payment.status = PaymentStatus.CONFIRMED;
    await this.payments.save(payment);

    await this.invoicing.createFromPayment(payment);
    await this.foundation.allocateFromPayment(payment, FOUNDATION_PERCENTAGE);
    await this.bookings.markConfirmed(payment.booking.id);
    // Fire-and-forget booking confirmation email (Â§1.3, Â§6)
    if (payment.booking.user?.email) {
      this.mail.sendBookingConfirmation({
        to: payment.booking.user.email,
        customerName: payment.booking.user.name ?? 'Customer',
        serviceName: payment.booking.service.name,
        scheduledAt: new Date(payment.booking.scheduledAt),
        address: payment.booking.address ?? 'â€”',
        zoneName: payment.booking.zone?.name ?? null,
        amount: payment.booking.service.price,
        travelFee: payment.booking.travelFee ?? '0',
      }).catch((e: Error) => this.logger.warn(`Confirmation email failed: ${e.message}`));

      // Payment receipt — formal document with VAT + Foundation
      const totalPaid = parseFloat(payment.amount);
      this.mail.sendPaymentReceipt({
        to: payment.booking.user.email,
        customerName: payment.booking.user.name ?? 'Customer',
        serviceName: payment.booking.service.name,
        amount: payment.booking.service.price,
        travelFee: payment.booking.travelFee ?? '0',
        method: payment.method,
        vatAmount: (totalPaid * 0.16).toFixed(2),
        foundationAmount: (totalPaid * 0.03).toFixed(2),
      }).catch((e: Error) => this.logger.warn(`Receipt email failed: ${e.message}`));
    }
    // Keep the in-memory object consistent with what markConfirmed() just
    // wrote to the database â€” without this, the response returned to the
    // caller shows the booking's stale pre-update status (still PENDING),
    // even though the real database row is correctly CONFIRMED.
    payment.booking.status = BookingStatus.CONFIRMED;

    return payment;
  }

  async markFailed(paymentId: string): Promise<void> {
    await this.payments.update({ id: paymentId }, { status: PaymentStatus.FAILED });
  }

  /**
   * Records a walk-in payment collected in person at the office â€” cash, or
   * M-Pesa paid directly to the business till/paybill outside this system.
   * Either way, the money has already changed hands by the time staff
   * enters this, so it always confirms immediately â€” never triggers an
   * STK Push (there's no point pushing a payment request to someone
   * standing right in front of you).
   */
  async recordWalkInPayment(booking: Booking, amount: string, method: PaymentMethod): Promise<Payment> {
    const payment = this.payments.create({
      booking,
      amount,
      method,
      status: PaymentStatus.PENDING,
    });
    const saved = await this.payments.save(payment);
    return this.confirm(saved.id);
  }

  /** For the payment page's status polling and the confirmation page. */
  findOne(paymentId: string): Promise<Payment> {
    return this.payments.findOneByOrFail({ id: paymentId });
  }
}
