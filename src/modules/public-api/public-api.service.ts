import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lead } from '../leads/domain/entities/lead.entity';
import { ApiKey } from '../api-keys/domain/entities/api-key.entity';
import { ApiUsage } from '../api-keys/domain/entities/api-usage.entity';

@Injectable()
export class PublicApiService {
  constructor(
    @InjectRepository(Lead) private leadRepo: Repository<Lead>,
    @InjectRepository(ApiUsage) private apiUsageRepo: Repository<ApiUsage>,
  ) {}

  async getInfo() {
    return {
      name: 'US Business Leads API',
      version: '1.0',
      region: 'United States',
      features: [
        'lead search',
        'bulk lead extraction',
        'csv export',
        'random leads',
        'sample leads'
      ],
      plans: {
        free: 100,
        pro: 2000,
        ultra: 10000
      }
    };
  }

  async getCategories() {
    const results = await this.leadRepo
      .createQueryBuilder('lead')
      .select('DISTINCT(lead.category)', 'category')
      .orderBy('category', 'ASC')
      .getRawMany();
    
    return {
      data: results.map(r => r.category)
    };
  }

  async getSampleLeads() {
    // Optimized random offset approach
    const total = await this.leadRepo.count();
    const randomOffset = total > 5 ? Math.floor(Math.random() * (total - 5)) : 0;

    const items = await this.leadRepo.createQueryBuilder('lead')
      .skip(randomOffset)
      .take(5)
      .getMany();

    return { 
      data: items.map(this.mapLead) 
    };
  }

  async getUsageStats(apiKey: ApiKey) {
    return {
      plan: apiKey.rate_limit <= 100 ? 'free' : apiKey.rate_limit <= 2000 ? 'pro' : 'ultra',
      daily_limit: apiKey.rate_limit,
      requests_used: apiKey.usage_count,
      requests_remaining: Math.max(0, apiKey.rate_limit - apiKey.usage_count)
    };
  }

  async getLeads(
    city?: string,
    state?: string,
    zip_code?: string,
    category?: string,
    min_quality_score?: number,
    max_quality_score?: number,
    has_email?: boolean,
    has_website?: boolean,
    sortBy: string = 'quality_score',
    order: string = 'DESC',
    limit: number = 20,
    page: number = 1
  ) {
    const qb = this.leadRepo.createQueryBuilder('lead');
    
    if (city) qb.andWhere('lead.city = :city', { city });
    if (state) qb.andWhere('lead.state = :state', { state });
    if (zip_code) qb.andWhere('lead.zip_code = :zip_code', { zip_code });
    if (category) qb.andWhere('lead.category = :category', { category });

    if (min_quality_score) qb.andWhere('lead.quality_score >= :min_quality_score', { min_quality_score });
    if (max_quality_score) qb.andWhere('lead.quality_score <= :max_quality_score', { max_quality_score });
    
    if (has_email === true) qb.andWhere('lead.email IS NOT NULL AND lead.email != :empty', { empty: '' });
    if (has_website === true) qb.andWhere('lead.website IS NOT NULL AND lead.website != :empty', { empty: '' });

    const allowedSortFields = ['quality_score', 'business_name', 'created_at', 'city', 'state'];
    const validSortBy = allowedSortFields.includes(sortBy) ? `lead.${sortBy}` : 'lead.quality_score';
    const validOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const [items, total] = await qb
      .orderBy(validSortBy, validOrder)
      .take(limit)
      .skip((page - 1) * limit)
      .getManyAndCount();

    return {
      data: items.map(this.mapLead),
      meta: { total, page, limit }
    };
  }

  async searchLeads(
    keyword: string,
    city?: string,
    state?: string,
    zip_code?: string,
    min_quality_score?: number,
    max_quality_score?: number,
    limit: number = 20,
    page: number = 1
  ) {
    const qb = this.leadRepo.createQueryBuilder('lead')
      .where('(lead.business_name ILIKE :keyword OR lead.category ILIKE :keyword)', { keyword: `%${keyword}%` });
      
    if (city) qb.andWhere('lead.city = :city', { city });
    if (state) qb.andWhere('lead.state = :state', { state });
    if (zip_code) qb.andWhere('lead.zip_code = :zip_code', { zip_code });

    if (min_quality_score) qb.andWhere('lead.quality_score >= :min_quality_score', { min_quality_score });
    if (max_quality_score) qb.andWhere('lead.quality_score <= :max_quality_score', { max_quality_score });

    const [items, total] = await qb
      .orderBy('lead.quality_score', 'DESC')
      .take(limit)
      .skip((page - 1) * limit)
      .getManyAndCount();

    return { 
      data: items.map(this.mapLead),
      meta: { total, page, limit }
    };
  }

  async getBulkLeads(state?: string, city?: string, category?: string, limit: number = 50, page: number = 1) {
    const qb = this.leadRepo.createQueryBuilder('lead');
    
    if (state) qb.andWhere('lead.state = :state', { state });
    if (city) qb.andWhere('lead.city = :city', { city });
    if (category) qb.andWhere('lead.category = :category', { category });

    const [items, total] = await qb
      .orderBy('lead.created_at', 'DESC')
      .take(limit)
      .skip((page - 1) * limit)
      .getManyAndCount();

    return { 
      data: items.map(this.mapLead),
      meta: { total, page, limit }
    };
  }

  async getRandomLeads(limit: number = 10) {
    const total = await this.leadRepo.count();
    const randomOffset = total > limit ? Math.floor(Math.random() * (total - limit)) : 0;

    const items = await this.leadRepo.createQueryBuilder('lead')
      .skip(randomOffset)
      .take(limit)
      .getMany();

    return { data: items.map(this.mapLead) };
  }

  async exportLeads(state?: string, category?: string) {
    const qb = this.leadRepo.createQueryBuilder('lead');
    
    if (state) qb.andWhere('lead.state = :state', { state });
    if (category) qb.andWhere('lead.category = :category', { category });

    const items = await qb.limit(1000).getMany();
    
    const headers = ['business_name', 'phone', 'email', 'website', 'city', 'state', 'zip_code', 'category'];
    const rows = items.map(l => [
      l.business_name,
      l.phone,
      l.email,
      l.website || '',
      l.city,
      l.state || '',
      l.zip_code || '',
      l.category
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    return csvContent;
  }

  private mapLead(lead: Lead) {
    return {
      business_name: lead.business_name,
      phone: lead.phone,
      email: lead.email,
      website: lead.website || null,
      city: lead.city,
      state: lead.state || null,
      zip_code: lead.zip_code || null,
      category: lead.category,
      quality_score: lead.quality_score,
    };
  }

  async getUsageAnalytics() {
    return this.apiUsageRepo.find({
      order: { timestamp: 'DESC' },
      take: 100
    });
  }

  async getTopEndpoints() {
    return this.apiUsageRepo.createQueryBuilder('usage')
      .select('usage.endpoint', 'endpoint')
      .addSelect('COUNT(usage.id)', 'request_count')
      .addSelect('AVG(usage.response_time)', 'average_response_time')
      .groupBy('usage.endpoint')
      .orderBy('request_count', 'DESC')
      .limit(10)
      .getRawMany();
  }

  async getDailyRequests() {
    // In SQLite, DATE() can be used to extract the date
    return this.apiUsageRepo.createQueryBuilder('usage')
      .select('DATE(usage.timestamp)', 'date')
      .addSelect('COUNT(usage.id)', 'request_count')
      .addSelect('AVG(usage.response_time)', 'average_response_time')
      .groupBy('DATE(usage.timestamp)')
      .orderBy('date', 'DESC')
      .limit(30)
      .getRawMany();
  }
}
