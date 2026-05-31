import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateRefundDto } from './dto/create-refund.dto';
import { PaymentCallbackDto } from './dto/payment-callback.dto';
import { QueryPaymentsDto } from './dto/query-payments.dto';
import { PaymentChannel } from './enums/payment-channel.enum';
import { PaymentStatus } from './enums/payment-status.enum';
import { PaymentRecord } from './interfaces/payment-record.interface';
import { PaymentStorageService } from './storage/payment-storage.service';
import { ApiResponseDto } from '../common/response.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly storageService: PaymentStorageService) {}

  create(createPaymentDto: CreatePaymentDto) {
    const transactionId = uuidv4();
    const qrCodeUrl = this.generateQrCodeUrl(createPaymentDto.channel, transactionId);

    const paymentRecord: PaymentRecord = {
      transactionId,
      channel: createPaymentDto.channel,
      amount: createPaymentDto.amount,
      orderId: createPaymentDto.orderId,
      description: createPaymentDto.description,
      callbackUrl: createPaymentDto.callbackUrl,
      status: PaymentStatus.CREATED,
      qrCodeUrl,
      createdAt: new Date(),
      refundRecords: [],
      totalRefundedAmount: 0,
    };

    this.storageService.save(paymentRecord);

    return {
      transactionId,
      qrCodeUrl,
    };
  }

  scanQrcode(transactionId: string) {
    const payment = this.storageService.findById(transactionId);
    if (!payment) {
      throw new NotFoundException('支付记录不存在');
    }

    if (payment.status !== PaymentStatus.CREATED) {
      throw new BadRequestException('当前支付状态不允许扫码');
    }

    payment.status = PaymentStatus.PENDING;
    this.storageService.save(payment);

    return { success: true };
  }

  async callback(transactionId: string, callbackDto: PaymentCallbackDto) {
    const payment = this.storageService.findById(transactionId);
    if (!payment) {
      throw new NotFoundException('支付记录不存在');
    }

    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException('支付状态不允许回调');
    }

    payment.status = callbackDto.status;
    if (callbackDto.status === PaymentStatus.SUCCESS) {
      payment.paidAt = new Date();
    } else {
      payment.failReason = callbackDto.failReason;
    }

    this.storageService.save(payment);

    setImmediate(async () => {
      try {
        await this.notifyCallback(payment);
      } catch (error) {
        console.error('回调通知失败:', error);
      }
    });

    return { success: true };
  }

  refund(transactionId: string, refundDto: CreateRefundDto) {
    const payment = this.storageService.findById(transactionId);
    if (!payment) {
      throw new NotFoundException('支付记录不存在');
    }

    if (payment.status !== PaymentStatus.SUCCESS && 
        payment.status !== PaymentStatus.PARTIAL_REFUNDED) {
      throw new BadRequestException('只有支付成功的订单才能退款');
    }

    const remainingAmount = payment.amount - payment.totalRefundedAmount;
    if (refundDto.refundAmount > remainingAmount) {
      throw new BadRequestException('退款金额不能超过可退金额');
    }

    const refundRecord = {
      refundId: uuidv4(),
      refundAmount: refundDto.refundAmount,
      reason: refundDto.reason,
      refundTime: new Date(),
    };

    payment.refundRecords.push(refundRecord);
    payment.totalRefundedAmount += refundDto.refundAmount;

    if (payment.totalRefundedAmount === payment.amount) {
      payment.status = PaymentStatus.REFUNDED;
    } else {
      payment.status = PaymentStatus.PARTIAL_REFUNDED;
    }

    this.storageService.save(payment);

    return {
      refundId: refundRecord.refundId,
      success: true,
    };
  }

  findOne(transactionId: string) {
    const payment = this.storageService.findById(transactionId);
    if (!payment) {
      throw new NotFoundException('支付记录不存在');
    }
    return payment;
  }

  findAll(queryDto: QueryPaymentsDto) {
    let payments = this.storageService.findAll();

    if (queryDto.channel) {
      payments = payments.filter(p => p.channel === queryDto.channel);
    }

    if (queryDto.status) {
      payments = payments.filter(p => p.status === queryDto.status);
    }

    if (queryDto.startTime) {
      const start = new Date(queryDto.startTime);
      payments = payments.filter(p => p.createdAt >= start);
    }

    if (queryDto.endTime) {
      const end = new Date(queryDto.endTime);
      payments = payments.filter(p => p.createdAt <= end);
    }

    if (queryDto.orderId) {
      payments = payments.filter(p => p.orderId.includes(queryDto.orderId!));
    }

    const total = payments.length;
    const page = queryDto.page || 1;
    const limit = queryDto.limit || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const data = payments.slice(startIndex, endIndex);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private generateQrCodeUrl(channel: PaymentChannel, transactionId: string): string {
    const baseUrls = {
      [PaymentChannel.WECHAT]: 'https://api.mch.weixin.qq.com/qrcode',
      [PaymentChannel.ALIPAY]: 'https://openapi.alipay.com/gateway.do',
      [PaymentChannel.BANKCARD]: 'https://api.bank.com/pay',
    };
    return `${baseUrls[channel]}?transactionId=${transactionId}`;
  }

  private async notifyCallback(payment: PaymentRecord) {
    console.log(`异步通知商户: ${payment.callbackUrl}`);
    try {
      await axios.post(payment.callbackUrl, {
        transactionId: payment.transactionId,
        orderId: payment.orderId,
        status: payment.status,
        amount: payment.amount,
        paidAt: payment.paidAt,
        failReason: payment.failReason,
        timestamp: new Date().toISOString(),
      }, {
        timeout: 5000,
        headers: { 'Content-Type': 'application/json' },
      });
      console.log('回调通知成功:', payment.transactionId);
    } catch (error) {
      console.error('回调通知失败:', payment.transactionId, error.message);
    }
  }
}
