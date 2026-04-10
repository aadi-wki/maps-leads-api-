import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('api_keys')
export class ApiKey {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  user_id: number;

  @Column({ unique: true })
  api_key: string;

  @Column({ default: 'free' })
  plan_type: string; // free, pro, ultra

  @Column({ default: 100 })
  rate_limit: number;

  @Column({ default: 0 })
  usage_count: number;

  @Column({ type: 'timestamp', nullable: true })
  last_reset_at: Date;

  @CreateDateColumn()
  created_at: Date;
}
