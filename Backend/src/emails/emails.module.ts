import { Module } from '@nestjs/common';
import { EmailsService } from './emails.service';
import { EmailsController } from './emails.controller';
import { EmailTrackingController } from './email-tracking.controller';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [MailModule],
  controllers: [EmailsController, EmailTrackingController],
  providers: [EmailsService],
  exports: [EmailsService],
})
export class EmailsModule {}
