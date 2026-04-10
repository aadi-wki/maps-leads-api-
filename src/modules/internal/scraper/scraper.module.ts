import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScraperService } from './application/scraper.service';
import { ScraperSchedulerService } from './application/scraper-scheduler.service';
import { ScraperController } from './presentation/scraper.controller';
import { LeadsModule } from '../../leads/leads.module';
import { ScraperJob } from './domain/entities/scraper-job.entity';
import { ScraperLog } from './domain/entities/scraper-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScraperJob, ScraperLog]),
    LeadsModule
  ],
  controllers: [ScraperController],
  providers: [ScraperService, ScraperSchedulerService],
})
export class ScraperModule {}
