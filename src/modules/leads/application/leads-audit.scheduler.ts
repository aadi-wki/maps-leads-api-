import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { LeadQualityService } from './lead-quality.service';

@Injectable()
export class LeadsAuditScheduler {
  private readonly logger = new Logger(LeadsAuditScheduler.name);

  constructor(private readonly qualityService: LeadQualityService) {}

  @Cron('0 3 * * *') // Run at 3:00 AM daily
  async handleAudit() {
    this.logger.log('Executing daily lead quality re-analysis job...');
    await this.qualityService.reanalyzeActiveLeads();
    this.logger.log('Daily audit successfully completed.');
  }
}
