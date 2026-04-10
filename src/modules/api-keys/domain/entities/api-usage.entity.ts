import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApiKey } from './api-key.entity';

@Entity('api_usages')
export class ApiUsage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  api_key_id: number;

  @ManyToOne(() => ApiKey)
  @JoinColumn({ name: 'api_key_id' })
  api_key: ApiKey;

  @Column()
  endpoint: string;

  @Column({ nullable: true })
  response_time: number;

  @CreateDateColumn()
  timestamp: Date;
}
