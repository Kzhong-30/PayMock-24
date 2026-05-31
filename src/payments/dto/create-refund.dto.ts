import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min } from 'class-validator';

export class CreateRefundDto {
  @ApiProperty({ description: '退款金额（分）', example: 500 })
  @IsNumber()
  @Min(1)
  refundAmount: number;

  @ApiProperty({ description: '退款原因', example: '商品退货' })
  @IsString()
  reason: string;
}
