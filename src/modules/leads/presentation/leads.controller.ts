import { Controller, Get, Post, Body, Headers, Query, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { LeadsService } from '../leads.service';
import { UploadLeadDto } from './dtos/upload-lead.dto';
import { BuyLeadDto } from './dtos/buy-lead.dto';
import { ApiKeyGuard } from '../../../common/guards/api-key.guard';

@ApiExcludeController()
@Controller('internal/leads')
@UseGuards(ApiKeyGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post('upload')
  @UsePipes(new ValidationPipe({ transform: true }))
  async uploadLead(
    @Body() body: UploadLeadDto,
    @Headers('x-user-id') userId: string,
  ) {
    return this.leadsService.uploadLead(body, parseInt(userId || '1'));
  }

  @Get()
  async getLeads() {
    return this.leadsService.findAllUnsold();
  }

  @Get('premium')
  async getPremiumLeads() {
    return this.leadsService.findAllUnsold('premium');
  }

  @Get('standard')
  async getStandardLeads() {
    return this.leadsService.findAllUnsold('standard');
  }

  @Get('low-quality')
  async getLowQualityLeads() {
    return this.leadsService.findAllUnsold('low-quality');
  }

  @Get('top-rated')
  async getTopRated() {
    return this.leadsService.findTopRated();
  }

  @Get('by-score')
  async getByScore(@Query('min') min: string) {
    return this.leadsService.findByScore(parseInt(min || '0'));
  }

  @Get('stats/quality')
  async getQualityStats() {
    return this.leadsService.getQualityStats();
  }

  @Post('buy')
  @UsePipes(new ValidationPipe({ transform: true }))
  async buyLead(
    @Body() body: BuyLeadDto,
    @Headers('x-user-id') userId: string,
  ) {
    return this.leadsService.buyLead(body.leadId, parseInt(userId || '2'));
  }

  @Get('my-purchases')
  async getMyPurchases(
    @Headers('x-user-id') userId: string,
  ) {
    return this.leadsService.findPurchasedByUserId(parseInt(userId || '2'));
  }

  @Post('seed')
  async seed() {
    return this.leadsService.seedTestUsers();
  }
}
