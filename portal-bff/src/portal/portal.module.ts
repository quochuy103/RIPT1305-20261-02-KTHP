import { Module } from '@nestjs/common';
import { InvoiceMailerService } from './invoice-mailer.service';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';

@Module({
  controllers: [PortalController],
  providers: [PortalService, InvoiceMailerService],
})
export class PortalModule {}
