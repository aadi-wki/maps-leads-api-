import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeadsService } from '../../../leads/leads.service';
import { Lead } from '../../../leads/domain/entities/lead.entity';
import { GoogleMapsEngine } from '../infrastructure/engines/google-maps.engine';
import { JustDialEngine } from '../infrastructure/engines/justdial.engine';
import { IndiaMartEngine } from '../infrastructure/engines/indiamart.engine';
import { ScraperJob } from '../domain/entities/scraper-job.entity';
import { ScraperLog } from '../domain/entities/scraper-log.entity';

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);
  private readonly googleMapsEngine = new GoogleMapsEngine();
  private readonly justDialEngine = new JustDialEngine();
  private readonly indiaMartEngine = new IndiaMartEngine();

  constructor(
    private readonly leadsService: LeadsService,
    @InjectRepository(ScraperJob) private jobRepo: Repository<ScraperJob>,
    @InjectRepository(ScraperLog) private logRepo: Repository<ScraperLog>,
  ) {}

  async runScrapeJob(query: string, city: string, category: string, source: string, jobId?: number) {
    this.logger.log(`Starting scrape job: query="${query}", city="${city}", category="${category}", source="${source}"`);

    // Run in background
    this.executeJob(query, city, category, source, jobId).catch(err => {
      this.logger.error(`Scrape job failed: ${err.message}`, err.stack);
    });

    return { message: 'Scrape job started in background' };
  }

  async executeJob(query: string, city: string, category: string, source: string, jobId?: number) {
    const log = this.logRepo.create({
      jobId: jobId || 0,
      status: 'processing',
    });
    await this.logRepo.save(log);

    let leads: Partial<Lead>[] = [];
    let failedCount = 0;

    try {
      switch (source.toLowerCase()) {
        case 'google':
          leads = await this.googleMapsEngine.scrape(query, city, category);
          break;
        case 'justdial':
          leads = await this.justDialEngine.scrape(query, city, category);
          break;
        case 'indiamart':
          leads = await this.indiaMartEngine.scrape(query, city, category);
          break;
        default:
          throw new Error(`Unsupported source: ${source}`);
      }

      this.logger.log(`Scraped ${leads.length} leads from ${source}. Ingesting...`);
      
      const stats = await this.leadsService.ingestLeads(leads);
      
      log.scrapedCount = stats.total;
      log.savedCount = stats.saved;
      log.failedCount = stats.skipped; // or real failures if tracked
      log.status = 'completed';
      this.logger.log(`Successfully ingested ${stats.saved} new leads.`);
    } catch (error) {
      log.status = 'failed';
      log.error = error.message;
      this.logger.error(`Execution error: ${error.message}`);
    } finally {
      log.finishedAt = new Date();
      await this.logRepo.save(log);
    }
  }

  async getJobs() {
    return this.jobRepo.find();
  }

  async getLogs() {
    return this.logRepo.find({ order: { startedAt: 'DESC' }, take: 50 });
  }

  async runJobById(id: number) {
    const job = await this.jobRepo.findOne({ where: { id } });
    if (!job) throw new Error('Job not found');
    return this.runScrapeJob(job.query, job.city, job.category, job.source, job.id);
  }
}
