import { Module } from '@nestjs/common';
import { LeadsController } from './presentation/leads.controller';
import { LeadsService } from './leads.service';
import { LeadQualityService } from './application/lead-quality.service';
import { LeadsAuditScheduler } from './application/leads-audit.scheduler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lead } from './domain/entities/lead.entity';
import { User } from '../users/domain/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Lead, User])],
  controllers: [LeadsController],
  providers: [LeadsService, LeadQualityService, LeadsAuditScheduler],
  exports: [LeadsService, LeadQualityService],
})
export class LeadsModule {}
