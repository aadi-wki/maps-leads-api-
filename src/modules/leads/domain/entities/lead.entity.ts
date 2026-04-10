import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('leads')
export class Lead {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'business_name' })
  business_name: string;

  @Column()
  phone: string;

  @Column()
  email: string;

  @Index()
  @Column()
  city: string;

  @Index()
  @Column({ nullable: true })
  state: string;

  @Index()
  @Column({ nullable: true })
  zip_code: string;

  @Index()
  @Column()
  category: string;

  @Column({ nullable: true })
  website: string;

  @Index()
  @Column({ default: 0, type: 'int' })
  quality_score: number;

  @Column({ default: 'standard' })
  quality_tier: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column({ default: false })
  is_sold: boolean;

  @Column({ nullable: true })
  seller_id: number;

  @Column({ nullable: true })
  buyer_id: number;

  @CreateDateColumn()
  created_at: Date;
}
