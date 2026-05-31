import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaymentStatus } from '../enums/payment-status.enum';

export class PaymentCallbackDto {
  @ApiProperty({
    enum: [PaymentStatus.SUCCESS, PaymentStatus.FAILED],
    description: '支付状态',
    example: PaymentStatus.SUCCESS,
  })
  @IsEnum([PaymentStatus.SUCCESS, PaymentStatus.FAILED])
  status: PaymentStatus.SUCCESS | PaymentStatus.FAILED;

  @ApiProperty({ description: '失败原因', required: false })
  @IsOptional()
  @IsString()
  failReason?: string;
}
