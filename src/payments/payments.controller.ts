import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiResponseDto } from '../common/response.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateRefundDto } from './dto/create-refund.dto';
import { PaymentCallbackDto } from './dto/payment-callback.dto';
import { QueryPaymentsDto } from './dto/query-payments.dto';
import { PaymentRecord } from './interfaces/payment-record.interface';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: '发起支付', description: '创建支付订单，返回支付流水号和模拟二维码地址' })
  @ApiBody({ type: CreatePaymentDto })
  @ApiResponse({ status: 200, description: '创建成功', type: ApiResponseDto })
  @ApiResponse({ status: 400, description: '参数错误' })
  create(@Body() createPaymentDto: CreatePaymentDto): ApiResponseDto<{ transactionId: string; qrCodeUrl: string }> {
    const result = this.paymentsService.create(createPaymentDto);
    return ApiResponseDto.success(result, '支付订单创建成功');
  }

  @Put(':transactionId/scan')
  @ApiOperation({ summary: '模拟扫码', description: '模拟用户扫码操作，将支付状态从 CREATED 转为 PENDING' })
  @ApiResponse({ status: 200, description: '扫码成功', type: ApiResponseDto })
  @ApiResponse({ status: 400, description: '当前状态不允许扫码' })
  @ApiResponse({ status: 404, description: '支付记录不存在' })
  scanQrcode(@Param('transactionId') transactionId: string): ApiResponseDto<{ success: boolean }> {
    const result = this.paymentsService.scanQrcode(transactionId);
    return ApiResponseDto.success(result, '扫码成功');
  }

  @Post(':transactionId/callback')
  @ApiOperation({ summary: '支付回调', description: '模拟支付网关回调，更新支付状态并异步通知商户' })
  @ApiBody({ type: PaymentCallbackDto })
  @ApiResponse({ status: 200, description: '回调处理成功', type: ApiResponseDto })
  @ApiResponse({ status: 400, description: '支付状态不允许回调' })
  @ApiResponse({ status: 404, description: '支付记录不存在' })
  async callback(
    @Param('transactionId') transactionId: string,
    @Body() callbackDto: PaymentCallbackDto,
  ): Promise<ApiResponseDto<{ success: boolean }>> {
    const result = await this.paymentsService.callback(transactionId, callbackDto);
    return ApiResponseDto.success(result, '回调处理成功');
  }

  @Post(':transactionId/refund')
  @ApiOperation({ summary: '申请退款', description: '对已支付成功的订单发起退款，支持全额和部分退款' })
  @ApiBody({ type: CreateRefundDto })
  @ApiResponse({ status: 200, description: '退款申请成功', type: ApiResponseDto })
  @ApiResponse({ status: 400, description: '只有支付成功的订单才能退款或退款金额超限' })
  @ApiResponse({ status: 404, description: '支付记录不存在' })
  refund(
    @Param('transactionId') transactionId: string,
    @Body() refundDto: CreateRefundDto,
  ): ApiResponseDto<{ refundId: string; success: boolean }> {
    const result = this.paymentsService.refund(transactionId, refundDto);
    return ApiResponseDto.success(result, '退款申请成功');
  }

  @Get(':transactionId')
  @ApiOperation({ summary: '查询支付详情', description: '根据支付流水号查询支付订单详细信息，含退款记录' })
  @ApiResponse({ status: 200, description: '查询成功', type: ApiResponseDto })
  @ApiResponse({ status: 404, description: '支付记录不存在' })
  findOne(@Param('transactionId') transactionId: string): ApiResponseDto<PaymentRecord> {
    const result = this.paymentsService.findOne(transactionId);
    return ApiResponseDto.success(result, '查询成功');
  }

  @Get()
  @ApiOperation({ summary: '支付流水列表', description: '分页查询支付流水，支持按渠道、状态、时间范围筛选' })
  @ApiResponse({ status: 200, description: '查询成功', type: ApiResponseDto })
  findAll(@Query() queryDto: QueryPaymentsDto): ApiResponseDto<{
    data: PaymentRecord[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = this.paymentsService.findAll(queryDto);
    return ApiResponseDto.success(result, '查询成功');
  }
}
