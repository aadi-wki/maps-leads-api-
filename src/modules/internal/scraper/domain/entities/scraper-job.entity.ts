import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('scraper_jobs')
export class ScraperJob {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  query: string;

  @Column()
  city: string;

  @Column()
  category: string;

  @Column()
  source: string;

  @Column({ default: '0 2 * * *' }) // Default 2:00 AM daily
  cron: string;

  @Column({ default: true })
  isActive: boolean;
}
