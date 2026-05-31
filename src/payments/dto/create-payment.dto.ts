import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsString, IsUrl, Min } from 'class-validator';
import { PaymentChannel } from '../enums/payment-channel.enum';

export class CreatePaymentDto {
  @ApiProperty({
    enum: PaymentChannel,
    description: '支付渠道',
    example: PaymentChannel.WECHAT,
  })
  @IsEnum(PaymentChannel)
  channel: PaymentChannel;

  @ApiProperty({ description: '支付金额（分）', example: 1000 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ description: '商户订单号', example: 'ORDER_20240101_001' })
  @IsString()
  orderId: string;

  @ApiProperty({ description: '支付描述', example: '商品购买' })
  @IsString()
  description: string;

  @ApiProperty({ description: '回调地址', example: 'https://example.com/callback' })
  @IsUrl()
  callbackUrl: string;
}
