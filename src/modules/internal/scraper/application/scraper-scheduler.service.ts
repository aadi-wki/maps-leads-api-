import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ScraperService } from './scraper.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScraperJob } from '../domain/entities/scraper-job.entity';

@Injectable()
export class ScraperSchedulerService implements OnModuleInit {
  private readonly logger = new Logger(ScraperSchedulerService.name);

  constructor(
    private readonly scraperService: ScraperService,
    @InjectRepository(ScraperJob) private jobRepo: Repository<ScraperJob>,
  ) {}

  async onModuleInit() {
    await this.seedPredefinedJobs();
  }

  private async seedPredefinedJobs() {
    const predefinedJobs = [
      { name: 'Delhi - Gyms', query: 'Gyms', city: 'Delhi', category: 'Gyms', source: 'google' },
      { name: 'Delhi - Digital Marketing Agencies', query: 'Digital Marketing Agencies', city: 'Delhi', category: 'Marketing', source: 'google' },
      { name: 'Mumbai - Real Estate Agents', query: 'Real Estate Agents', city: 'Mumbai', category: 'Real Estate', source: 'google' },
      { name: 'Mumbai - Gyms', query: 'Gyms', city: 'Mumbai', category: 'Gyms', source: 'google' },
      { name: 'Bangalore - Marketing Agencies', query: 'Marketing Agencies', city: 'Bangalore', category: 'Marketing', source: 'google' },
      { name: 'Bangalore - Startups', query: 'Startups', city: 'Bangalore', category: 'Startups', source: 'google' },
    ];

    for (const jobData of predefinedJobs) {
      const exists = await this.jobRepo.findOne({ where: { name: jobData.name } });
      if (!exists) {
        await this.jobRepo.save(this.jobRepo.create({ ...jobData, cron: '0 2 * * *' }));
        this.logger.log(`Seeded job: ${jobData.name}`);
      }
    }
  }

  @Cron('0 2 * * *') // Run at 2:00 AM daily
  async handleDailyScrape() {
    this.logger.log('Starting daily automated scraping jobs...');
    const activeJobs = await this.jobRepo.find({ where: { isActive: true } });
    
    // Run sequentially to avoid overloading the system
    for (const job of activeJobs) {
      try {
        this.logger.log(`Executing automated job: ${job.name}`);
        await this.scraperService.executeJob(job.query, job.city, job.category, job.source, job.id);
      } catch (error) {
        this.logger.error(`Automated job ${job.name} failed: ${error.message}`);
      }
    }
    this.logger.log('Daily automated scraping completed.');
  }
}
