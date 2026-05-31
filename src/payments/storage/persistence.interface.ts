import { PaymentRecord } from '../interfaces/payment-record.interface';

export interface PaymentPersistence {
  save(payment: PaymentRecord): Promise<void> | void;

  findById(transactionId: string): Promise<PaymentRecord | undefined> | PaymentRecord | undefined;

  findAll(): Promise<PaymentRecord[]> | PaymentRecord[];

  delete(transactionId: string): Promise<boolean> | boolean;
}
