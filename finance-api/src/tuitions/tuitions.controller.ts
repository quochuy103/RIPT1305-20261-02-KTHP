import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateSemesterDto } from './dto/create-semester.dto';
import { CreateTuitionDto } from './dto/create-tuition.dto';
import { InitPaymentDto } from './dto/init-payment.dto';
import { PayTuitionDto } from './dto/pay-tuition.dto';
import { WebhookPayloadDto } from './dto/webhook-payload.dto';
import { PaymentsGateway } from './payments.gateway';
import { TuitionsService } from './tuitions.service';

@Controller()
export class TuitionsController {
  private readonly internalSecret =
    process.env.PAYMENT_INTERNAL_SECRET || 'btl-topic04-internal-secret';

  constructor(
    private readonly tuitionsService: TuitionsService,
    private readonly paymentsGateway: PaymentsGateway,
  ) {}

  @Get('health')
  getHealth() {
    return {
      service: 'finance-api',
      status: 'UP',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('tuitions')
  findAll(
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    return this.tuitionsService.findAll({ studentId, status });
  }

  @Post('tuitions')
  @HttpCode(HttpStatus.CREATED)
  createTuition(@Body() dto: CreateTuitionDto) {
    return this.tuitionsService.createTuition(dto);
  }

  @Get('tuitions/:studentId')
  findByStudentId(
    @Param('studentId') studentId: string,
    @Query('semester') semester?: string,
  ) {
    return this.tuitionsService.findByStudentId(studentId, semester);
  }

  @Post('tuitions/:studentId/pay')
  @HttpCode(HttpStatus.OK)
  pay(@Param('studentId') studentId: string, @Body() dto: PayTuitionDto) {
    return this.tuitionsService.pay(studentId, dto);
  }

  @Post('payments/init/:studentId')
  @HttpCode(HttpStatus.CREATED)
  initPayment(
    @Param('studentId') studentId: string,
    @Body() dto: InitPaymentDto,
  ) {
    return this.tuitionsService.initOneTimePayment(studentId, dto);
  }

  @Post('payments/webhook')
  @HttpCode(HttpStatus.OK)
  handleWebhook(
    @Headers('x-webhook-signature') signature: string | undefined,
    @Body() payload: WebhookPayloadDto,
  ) {
    return this.tuitionsService.handleWebhook(signature, payload);
  }

  @Get('payments')
  findPayments(
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    return this.tuitionsService.findPayments({ studentId, status });
  }

  @Get('payments/:transactionId/invoice')
  getInvoice(@Param('transactionId') transactionId: string) {
    return this.tuitionsService.getInvoiceByTransactionId(transactionId);
  }

  @Get('semesters')
  findSemesters() {
    return this.tuitionsService.findSemesters();
  }

  @Post('semesters')
  @HttpCode(HttpStatus.CREATED)
  createSemester(@Body() dto: CreateSemesterDto) {
    return this.tuitionsService.createSemester(dto);
  }

  @Post('notifications/emit')
  @HttpCode(HttpStatus.OK)
  emitNotification(
    @Headers('x-internal-secret') secret: string | undefined,
    @Body()
    body: {
      studentId?: string;
      toStaff?: boolean;
      title?: string;
      message?: string;
      type?: 'info' | 'success' | 'warning';
    },
  ) {
    if (secret !== this.internalSecret) {
      throw new UnauthorizedException('Sai x-internal-secret.');
    }
    this.paymentsGateway.emitNotification(
      { studentId: body?.studentId, toStaff: Boolean(body?.toStaff) },
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: body?.title || 'Thông báo mới',
        message: body?.message || '',
        type: body?.type || 'info',
        createdAt: new Date().toISOString(),
      },
    );
    return { emitted: true };
  }
}
