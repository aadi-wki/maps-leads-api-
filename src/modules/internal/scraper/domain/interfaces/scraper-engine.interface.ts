import { Lead } from '../../../../leads/domain/entities/lead.entity';

export interface ScraperEngine {
  scrape(query: string, city: string, category: string): Promise<Partial<Lead>[]>;
}
