import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiUsage } from '../../api-keys/domain/entities/api-usage.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(ApiUsage) private apiUsageRepo: Repository<ApiUsage>,
  ) {}

  async getUsageAnalytics() {
    return this.apiUsageRepo.find({
      order: { timestamp: 'DESC' },
      take: 100
    });
  }

  async getTopEndpoints() {
    // Handling PostgreSQL syntax for aggregation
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
    // PostgreSQL uses DATE_TRUNC or casts for date extractions.
    // We will use DATE(timestamp) which works in both SQLite and Postgres nicely when casted, but raw SQL syntax differs. 
    // To be universally safe in Postgres:
    return this.apiUsageRepo.createQueryBuilder('usage')
      .select("TO_CHAR(usage.timestamp, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(usage.id)', 'request_count')
      .addSelect('AVG(usage.response_time)', 'average_response_time')
      .groupBy("TO_CHAR(usage.timestamp, 'YYYY-MM-DD')")
      .orderBy('date', 'DESC')
      .limit(30)
      .getRawMany();
  }
}
