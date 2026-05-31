import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseDto<T = any> {
  @ApiProperty({ description: '响应状态码', example: 200 })
  code: number;

  @ApiProperty({ description: '响应消息', example: '操作成功' })
  message: string;

  @ApiProperty({ description: '响应数据' })
  data?: T;

  constructor(code: number, message: string, data?: T) {
    this.code = code;
    this.message = message;
    this.data = data;
  }

  static success<T>(data?: T, message = '操作成功'): ApiResponseDto<T> {
    return new ApiResponseDto(200, message, data);
  }

  static error(code: number, message: string): ApiResponseDto {
    return new ApiResponseDto(code, message);
  }
}
