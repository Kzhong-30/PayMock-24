import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PaymentStorageService } from './storage/payment-storage.service';

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService, PaymentStorageService],
})
export class PaymentsModule {}
