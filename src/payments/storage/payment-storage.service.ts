import { Injectable } from '@nestjs/common';
import { PaymentRecord } from '../interfaces/payment-record.interface';
import { PaymentPersistence } from './persistence.interface';

@Injectable()
export class PaymentStorageService implements PaymentPersistence {
  private readonly payments: Map<string, PaymentRecord> = new Map();

  save(payment: PaymentRecord): void {
    this.payments.set(payment.transactionId, payment);
  }

  findById(transactionId: string): PaymentRecord | undefined {
    return this.payments.get(transactionId);
  }

  findAll(): PaymentRecord[] {
    return Array.from(this.payments.values());
  }

  delete(transactionId: string): boolean {
    return this.payments.delete(transactionId);
  }

  count(): number {
    return this.payments.size;
  }
}
