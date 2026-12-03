import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class WebhookPayloadDto {
  @IsIn(['payment.succeeded', 'payment.failed'], {
    message: 'event phải là payment.succeeded hoặc payment.failed',
  })
  event!: 'payment.succeeded' | 'payment.failed';

  @IsString()
  @IsNotEmpty({ message: 'transactionId không được để trống' })
  transactionId!: string;

  @IsNumber({}, { message: 'amount phải là số' })
  @Min(1, { message: 'amount phải lớn hơn 0' })
  amount!: number;

  @IsString()
  @IsNotEmpty({ message: 'gatewayRef không được để trống' })
  gatewayRef!: string;

  @IsOptional()
  @IsString()
  paidAt?: string;
}
