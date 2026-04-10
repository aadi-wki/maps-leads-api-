import { Controller } from '@nestjs/common';
import { ScraperSchedulerService } from '../application/scraper-scheduler.service';

/**
 * Scraper operations are strictly internal and background-driven.
 * HTTP routes have been disabled to prevent external invocation.
 */
import { ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@Controller('internal/scraper')
export class ScraperController {
  constructor(private readonly scraperSchedulerService: ScraperSchedulerService) {}
  // Routes safely removed for RapidAPI isolation. Background cron continues to run.
}
