import { PaymentChannel } from '../enums/payment-channel.enum';
import { PaymentStatus } from '../enums/payment-status.enum';
import { RefundRecord } from './refund-record.interface';

export interface PaymentRecord {
  transactionId: string;
  channel: PaymentChannel;
  amount: number;
  orderId: string;
  description: string;
  callbackUrl: string;
  status: PaymentStatus;
  failReason?: string;
  qrCodeUrl: string;
  createdAt: Date;
  paidAt?: Date;
  refundRecords: RefundRecord[];
  totalRefundedAmount: number;
}
