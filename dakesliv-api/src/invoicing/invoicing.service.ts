import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice, InvoiceStatus } from './invoice.entity';
import { Payment } from '../payments/payment.entity';
import { OdooClient } from './odoo-client';

const VAT_RATE = 0.16;

@Injectable()
export class InvoicingService {
  private readonly logger = new Logger(InvoicingService.name);
  private odoo: OdooClient | null = null;

  constructor(@InjectRepository(Invoice) private readonly invoices: Repository<Invoice>) {}

  private getOdoo(): OdooClient {
    const { ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_API_KEY } = process.env;
    if (!ODOO_URL || !ODOO_DB || !ODOO_USERNAME || !ODOO_API_KEY) {
      throw new Error('Odoo credentials not configured.');
    }
    if (!this.odoo) {
      this.odoo = new OdooClient(ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_API_KEY);
    }
    return this.odoo;
  }

  async createFromPayment(payment: Payment): Promise<Invoice> {
    const vatAmount = (parseFloat(payment.amount) * VAT_RATE).toFixed(2);
    const invoice = this.invoices.create({
      payment,
      vatAmount,
      status: InvoiceStatus.PENDING_ETIMS,
    });
    const saved = await this.invoices.save(invoice);

    // Fire-and-forget eTIMS transmission. If Odoo isn't configured,
    // the invoice stays PENDING_ETIMS and a retry job can pick it up later.
    this.transmitToOdoo(saved).catch((err) => {
      this.logger.warn(
        `[eTIMS pending] Invoice ${saved.id} not transmitted: ${err?.message ?? err}`,
      );
    });

    return saved;
  }

  async findPendingRetries(): Promise<Invoice[]> {
    return this.invoices.find({
      where: { status: InvoiceStatus.PENDING_ETIMS },
      take: 50,
    });
  }

  private async transmitToOdoo(invoice: Invoice): Promise<void> {
    const { ODOO_VAT_TAX_ID } = process.env;
    if (!ODOO_VAT_TAX_ID) {
      throw new Error(
        'ODOO_VAT_TAX_ID not set — invoice will be retried once configured.',
      );
    }

    const odoo = this.getOdoo();
    const { payment } = invoice;
    const { booking } = payment;
    const { user, service } = booking;

    // The OdooClient expects partnerId (number), description, amount, vatTaxId.
    // We pass a numeric partnerId of 1 (default "Dakesliv Customer" partner in Odoo)
    // — this can be replaced with a real partner lookup when Odoo is configured.
    const odooId = await odoo.createInvoice({
      partnerId: 1,
      description: `${service.name} — DAKESLIV ${service.businessUnit?.name ?? ''}`.trim() + ` (${user.name ?? user.phone})`,
      amount: parseFloat(payment.amount),
      vatTaxId: Number(ODOO_VAT_TAX_ID),
    });

    // Entity uses ISSUED, not TRANSMITTED
    invoice.status = InvoiceStatus.ISSUED;
    invoice.kraControlNumber = String(odooId);
    await this.invoices.save(invoice);
  }
}