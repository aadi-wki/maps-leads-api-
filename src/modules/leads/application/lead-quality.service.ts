import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { Lead } from '../domain/entities/lead.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

@Injectable()
export class LeadQualityService {
  private readonly logger = new Logger(LeadQualityService.name);
  private readonly freeEmailDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'];

  constructor(
    @InjectRepository(Lead) private leadRepo: Repository<Lead>,
  ) {}

  async analyzeLead(lead: Partial<Lead>): Promise<{ score: number; tier: string; price: number }> {
    let score = 0;

    // 1. Phone Format Validation (+25)
    if (lead.phone && this.isValidPhone(lead.phone)) {
      score += 25;
    }

    // 2. Website Performance & Availability (+20 online, +10 if fast)
    if (lead.website) {
      const siteStats = await this.checkWebsitePerformance(lead.website);
      if (siteStats.online) {
        score += 20;
        if (siteStats.responseTime < 1000) {
          score += 10;
        }
      }
    }

    // 3. Email Domain Reputation (+15)
    if (lead.email && this.isEmailCredible(lead.email)) {
      score += 15;
    }

    // 4. Business Name Quality (+10)
    if (lead.business_name && this.isBusinessNameClean(lead.business_name)) {
      score += 30;
    }

    // 5. Uniqueness (+20)
    if (lead.business_name && lead.phone) {
      const isUnique = await this.checkUniqueness(lead.business_name, lead.phone);
      if (isUnique) {
        score += 20;
      }
    }

    let tier = 'low-quality';
    let price = 40;

    if (score >= 85) {
      tier = 'premium';
      price = 150;
    } else if (score >= 65) {
      tier = 'standard';
      price = 90;
    }

    return { score, tier, price };
  }

  private isValidPhone(phone: string): boolean {
    if (!phone || phone.includes('*')) return false;
    // Attempt to parse as international or local (defaults to IN for priority cities)
    const phoneNumber = parsePhoneNumberFromString(phone, 'IN');
    return phoneNumber?.isValid() || false;
  }

  private async checkWebsitePerformance(url: string): Promise<{ online: boolean; responseTime: number }> {
    const start = Date.now();
    try {
      if (!url.startsWith('http')) url = 'https://' + url;
      const response = await axios.get(url, { timeout: 3000 });
      const duration = Date.now() - start;
      return {
        online: response.status >= 200 && response.status < 400,
        responseTime: duration
      };
    } catch (e) {
      return { online: false, responseTime: 9999 };
    }
  }

  private isEmailCredible(email: string): boolean {
    if (!email || email === '****@****.***' || email.includes('pending')) return false;
    const domain = email.split('@')[1]?.toLowerCase();
    if (!domain) return false;
    return !this.freeEmailDomains.includes(domain);
  }

  private isBusinessNameClean(name: string): boolean {
    if (!name || name.length < 3) return false;
    // Check for "spammy" patterns: excessive caps, excessive special characters
    const capsCount = (name.match(/[A-Z]/g) || []).length;
    if (capsCount > name.length * 0.5 && name.length > 10) return false;
    
    const specialChars = (name.match(/[^a-zA-Z0-9\s]/g) || []).length;
    if (specialChars > 3) return false;
    
    return true;
  }

  private async checkUniqueness(business_name: string, phone: string): Promise<boolean> {
    const existing = await this.leadRepo.findOne({ where: { business_name, phone } });
    return !existing;
  }

  // Periodic Audit Method
  async reanalyzeActiveLeads() {
    this.logger.log('Starting background lead quality audit...');
    const activeLeads = await this.leadRepo.find({ where: { is_sold: false } });
    
    for (const lead of activeLeads) {
      const quality = await this.analyzeLead(lead);
      
      // Update if quality changed
      if (quality.score !== lead.quality_score) {
        lead.quality_score = quality.score;
        lead.quality_tier = quality.tier;
        lead.price = quality.price;
        await this.leadRepo.save(lead);
      }
    }
    this.logger.log(`Audit complete. Processed ${activeLeads.length} leads.`);
  }

  async getQualityStats() {
    const total = await this.leadRepo.count({ where: { is_sold: false } });
    const premium = await this.leadRepo.count({ where: { is_sold: false, quality_tier: 'premium' } });
    const standard = await this.leadRepo.count({ where: { is_sold: false, quality_tier: 'standard' } });
    const low = await this.leadRepo.count({ where: { is_sold: false, quality_tier: 'low-quality' } });

    return {
      total_active_leads: total,
      distribution: {
        premium,
        standard,
        low_quality: low
      },
      premium_percentage: total > 0 ? (premium / total) * 100 : 0
    };
  }
}
