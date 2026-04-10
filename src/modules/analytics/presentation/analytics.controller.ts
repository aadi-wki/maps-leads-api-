import { Controller, Get, UseGuards } from '@nestjs/common';
import { AnalyticsService } from '../application/analytics.service';
import { ApiTags, ApiOperation, ApiExcludeController } from '@nestjs/swagger';
import { ApiKeyGuard } from '../../../common/guards/api-key.guard';

@ApiExcludeController()
@ApiTags('API Analytics')
@UseGuards(ApiKeyGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('usage')
  @ApiOperation({ summary: 'Get latest API usage logs' })
  async getUsageAnalytics() {
    return this.analyticsService.getUsageAnalytics();
  }

  @Get('top-endpoints')
  @ApiOperation({ summary: 'Get top endpoints by request count' })
  async getTopEndpoints() {
    return this.analyticsService.getTopEndpoints();
  }

  @Get('daily-requests')
  @ApiOperation({ summary: 'Get daily request trends' })
  async getDailyRequests() {
    return this.analyticsService.getDailyRequests();
  }
}
