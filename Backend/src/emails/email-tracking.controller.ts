import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Response } from 'express';
import { EmailsService } from './emails.service';

// 1x1 transparent GIF, used as the open-tracking pixel.
const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7',
  'base64',
);

@ApiTags('email-tracking')
@Controller('track')
export class EmailTrackingController {
  constructor(private readonly emailsService: EmailsService) {}

  @Get('open/:emailId')
  @ApiExcludeEndpoint() // not meaningful to call manually from Swagger
  async trackOpen(@Param('emailId') emailId: string, @Res() res: Response) {
    await this.emailsService.recordOpen(emailId);
    res.set('Content-Type', 'image/gif');
    res.set('Cache-Control', 'no-store');
    res.send(TRANSPARENT_GIF);
  }

  @Get('click/:emailId')
  @ApiExcludeEndpoint()
  async trackClick(
    @Param('emailId') emailId: string,
    @Query('url') url: string,
    @Res() res: Response,
  ) {
    const destination = await this.emailsService.recordClick(emailId, url);
    res.redirect(destination);
  }
}
