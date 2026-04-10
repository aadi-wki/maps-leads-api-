import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('scraper_logs')
export class ScraperLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  jobId: number;

  @CreateDateColumn()
  startedAt: Date;

  @Column({ nullable: true })
  finishedAt: Date;

  @Column({ default: 0 })
  scrapedCount: number;

  @Column({ default: 0 })
  savedCount: number;

  @Column({ default: 0 })
  failedCount: number;

  @Column({ default: 'processing' })
  status: string;

  @Column({ type: 'text', nullable: true })
  error: string;
}
