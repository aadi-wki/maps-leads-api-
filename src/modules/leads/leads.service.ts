import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, MoreThanOrEqual } from 'typeorm';
import { Lead } from './domain/entities/lead.entity';
import { User, UserRole } from '../users/domain/entities/user.entity';

import { LeadQualityService } from './application/lead-quality.service';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(Lead) private leadRepo: Repository<Lead>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private dataSource: DataSource,
    private qualityService: LeadQualityService,
  ) {}

  async uploadLead(data: Partial<Lead>, sellerId: number) {
    const quality = await this.qualityService.analyzeLead(data);
    
    const lead = this.leadRepo.create({
      ...data,
      seller_id: sellerId,
      is_sold: false,
      quality_score: quality.score,
      quality_tier: quality.tier,
      price: quality.price,
    });
    return this.leadRepo.save(lead);
  }

  async findAllUnsold(tier?: string) {
    // Hidden phone and email for unsold leads
    const whereCondition: any = { is_sold: false };
    if (tier) whereCondition.quality_tier = tier;

    const leads = await this.leadRepo.find({
      where: whereCondition,
      order: { quality_score: 'DESC' }
    });
    
    return leads.map(lead => this.maskLeadData(lead));
  }

  async findTopRated() {
    const leads = await this.leadRepo.find({
      where: { is_sold: false, quality_score: MoreThanOrEqual(90) as any },
      order: { quality_score: 'DESC' }
    });
    return leads.map(lead => this.maskLeadData(lead));
  }

  async findByScore(min: number) {
    const leads = await this.leadRepo.find({
      where: { is_sold: false, quality_score: MoreThanOrEqual(min) as any },
      order: { quality_score: 'DESC' }
    });
    return leads.map(lead => this.maskLeadData(lead));
  }

  async getQualityStats() {
    return this.qualityService.getQualityStats();
  }

  private maskLeadData(lead: Lead) {
    const { phone, email, ...publicData } = lead;
    return { 
      ...publicData, 
      phone: '***-***-****', 
      email: '****@****.***' 
    };
  }

  async buyLead(leadId: number, buyerId: number) {
    return this.dataSource.transaction(async (manager) => {
      const lead = await manager.findOne(Lead, { 
        where: { id: leadId, is_sold: false }
      });
      
      if (!lead) throw new NotFoundException('Lead not found or already sold');

      const buyer = await manager.findOne(User, { 
        where: { id: buyerId }
      });
      
      if (!buyer) throw new NotFoundException('Buyer not found');

      if (Number(buyer.credits) < Number(lead.price)) {
        throw new BadRequestException('Insufficient credits');
      }

      buyer.credits = Number(buyer.credits) - Number(lead.price);
      await manager.save(buyer);

      lead.is_sold = true;
      lead.buyer_id = buyerId;
      await manager.save(lead);

      return lead;
    });
  }

  async findPurchasedByUserId(userId: number) {
    return this.leadRepo.find({
      where: { buyer_id: userId, is_sold: true }
    });
  }

  async getSystemUser() {
    let systemUser = await this.userRepo.findOne({ where: { email: 'system@internal' } });
    if (!systemUser) {
      systemUser = await this.userRepo.save(this.userRepo.create({
        email: 'system@internal',
        role: UserRole.SELLER,
        credits: 0
      }));
    }
    return systemUser;
  }

  async ingestLeads(leads: Partial<Lead>[]) {
    const systemUser = await this.getSystemUser();
    const results: Lead[] = [];
    let savedCount = 0;
    let skippedCount = 0;
    
    for (const data of leads) {
      // Check for duplicates based on business_name and phone
      const existing = await this.leadRepo.findOne({
        where: { business_name: data.business_name, phone: data.phone }
      });

      if (!existing) {
        const quality = await this.qualityService.analyzeLead(data);
        const lead = this.leadRepo.create({
          ...data,
          seller_id: systemUser.id,
          is_sold: false,
          quality_score: quality.score,
          quality_tier: quality.tier,
          price: quality.price,
        });
        await this.leadRepo.save(lead);
        savedCount++;
      } else {
        skippedCount++;
      }
    }
    return {
      total: leads.length,
      saved: savedCount,
      skipped: skippedCount
    };
  }

  async seedTestUsers() {
    const system = await this.getSystemUser();

    const seller = await this.userRepo.save(this.userRepo.create({
      email: 'seller@example.com',
      role: UserRole.SELLER,
      credits: 0
    })).catch(() => null);

    const buyer = await this.userRepo.save(this.userRepo.create({
      email: 'buyer@example.com',
      role: UserRole.BUYER,
      credits: 1000
    })).catch(() => null);

    return { system, seller, buyer };
  }
}
