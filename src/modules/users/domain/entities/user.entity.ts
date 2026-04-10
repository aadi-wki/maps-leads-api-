import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

export enum UserRole {
  SELLER = 'seller',
  BUYER = 'buyer',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({
    type: 'varchar',
    default: UserRole.BUYER,
  })
  role: UserRole;

  @Column({ default: 0 })
  credits: number;
}
