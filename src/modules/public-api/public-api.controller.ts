import { Controller, Get, Query, UseGuards, DefaultValuePipe, ParseIntPipe, UseInterceptors, Res, Req, ParseBoolPipe } from '@nestjs/common';
import { PublicApiService } from './public-api.service';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { ApiTags, ApiOperation, ApiQuery, ApiHeader, ApiResponse } from '@nestjs/swagger';
import { CacheInterceptor } from '@nestjs/cache-manager';

@ApiTags('Public Leads API')
@ApiHeader({
  name: 'x-rapidapi-key',
  description: 'RapidAPI Key for authentication',
  required: false,
})
@ApiHeader({
  name: 'x-rapidapi-host',
  description: 'RapidAPI Host (e.g., us-leads-api.p.rapidapi.com)',
  required: false,
})
@UseGuards(ApiKeyGuard)
@Controller()
export class PublicApiController {
  constructor(private readonly publicApiService: PublicApiService) {}

  @Get('info')
  @ApiOperation({ 
    summary: 'API Information',
    description: 'Returns metadata about the US Business Leads API including available plan limits and supported features.'
  })
  async getInfo() {
    return this.publicApiService.getInfo();
  }

  @Get('leads/sample')
  @ApiOperation({ 
    summary: 'Free Sample Extraction',
    description: 'Returns exactly 5 random leads to test the API data structure without complex filters. Extremely fast random extraction.'
  })
  @ApiResponse({ 
    status: 200, 
    description: '5 high-quality sample leads',
    schema: {
      example: {
        success: true,
        data: [
          {
            business_name: "Sample Tech Solutions",
            phone: "+1 555-0199",
            email: "contact@sampletech.com",
            website: "https://sampletech.com",
            city: "San Francisco",
            state: "CA",
            zip_code: "94105",
            category: "Software Development",
            quality_score: 95
          }
        ]
      }
    }
  })
  async getSampleLeads() {
    return this.publicApiService.getSampleLeads();
  }

  @Get('categories')
  @ApiOperation({ 
    summary: 'Category Discovery',
    description: 'Returns a unique list of all business categories available in the database.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'List of categories',
    schema: {
      example: {
        success: true,
        data: ["Dentists", "Gyms", "Lawyers", "Real Estate", "Restaurants"]
      }
    }
  })
  async getCategories() {
    return this.publicApiService.getCategories();
  }

  @Get('usage')
  @ApiOperation({ 
    summary: 'API Usage Stats',
    description: 'Returns real-time usage metrics for the API key used in the request.'
  })
  @ApiResponse({ 
    status: 200,
    description: 'Current usage statistics',
    schema: {
      example: {
        success: true,
        data: {
          plan: "pro",
          daily_limit: 2000,
          requests_used: 125,
          requests_remaining: 1875
        }
      }
    }
  })
  async getUsageStats(@Req() req: any) {
    // apiKey is attached to request by ApiKeyGuard
    return {
      success: true,
      data: await this.publicApiService.getUsageStats(req.api_key)
    };
  }

  @UseInterceptors(CacheInterceptor)
  @Get('leads')
  @ApiOperation({ 
    summary: 'List and filter business leads',
    description: 'Retrieve a paginated list of business leads with advanced filtering and sorting options.'
  })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiQuery({ name: 'state', required: false, description: 'Filter by 2-letter state code (e.g. CA, NY)' })
  @ApiQuery({ name: 'zip_code', required: false, description: 'Filter by zip code' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by business category' })
  @ApiQuery({ name: 'min_quality_score', required: false, description: 'Minimum quality score (0-100)' })
  @ApiQuery({ name: 'max_quality_score', required: false, description: 'Maximum quality score (0-100)' })
  @ApiQuery({ name: 'has_email', required: false, type: 'boolean', description: 'Only show leads with an email address' })
  @ApiQuery({ name: 'has_website', required: false, type: 'boolean', description: 'Only show leads with a website' })
  @ApiQuery({ name: 'sort_by', required: false, enum: ['quality_score', 'business_name', 'city', 'state'], description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: ['asc', 'desc'], description: 'Sort direction' })
  @ApiQuery({ name: 'limit', required: false, description: 'Results per page (max 100)', example: 20 })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  async getLeads(
    @Query('city') city?: string,
    @Query('state') state?: string,
    @Query('zip_code') zipCode?: string,
    @Query('category') category?: string,
    @Query('min_quality_score') minQuality?: number,
    @Query('max_quality_score') maxQuality?: number,
    @Query('has_email') hasEmail?: string,
    @Query('has_website') hasWebsite?: string,
    @Query('sort_by') sortBy?: string,
    @Query('order') order?: string,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit?: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
  ) {
    const safeLimit = Math.min(limit || 20, 100);
    const hasEmailBool = hasEmail === 'true';
    const hasWebsiteBool = hasWebsite === 'true';
    
    return this.publicApiService.getLeads(
      city, 
      state, 
      zipCode, 
      category, 
      minQuality, 
      maxQuality, 
      hasEmailBool, 
      hasWebsiteBool, 
      sortBy, 
      order, 
      safeLimit, 
      page
    );
  }

  @UseInterceptors(CacheInterceptor)
  @Get('search')
  @ApiOperation({ 
    summary: 'Advanced Keyword Search',
    description: 'Search leads using keywords across business names and categories with additional quality and location filters.'
  })
  @ApiQuery({ name: 'keyword', required: true, description: 'Search term for business name or category' })
  @ApiQuery({ name: 'city', required: false })
  @ApiQuery({ name: 'state', required: false })
  @ApiQuery({ name: 'zip_code', required: false })
  @ApiQuery({ name: 'min_quality_score', required: false })
  @ApiQuery({ name: 'max_quality_score', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  async searchLeads(
    @Query('keyword') keyword: string,
    @Query('city') city?: string,
    @Query('state') state?: string,
    @Query('zip_code') zipCode?: string,
    @Query('min_quality_score') minQuality?: number,
    @Query('max_quality_score') maxQuality?: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit?: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
  ) {
    const safeLimit = Math.min(limit || 20, 100);
    return this.publicApiService.searchLeads(keyword, city, state, zipCode, minQuality, maxQuality, safeLimit, page);
  }

  @Get('leads/random')
  @ApiOperation({ summary: 'Get random verified leads' })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  async getRandomLeads(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const safeLimit = Math.min(limit || 10, 50);
    return this.publicApiService.getRandomLeads(safeLimit);
  }

  @UseInterceptors(CacheInterceptor)
  @Get('leads/bulk')
  @ApiOperation({ 
    summary: 'Bulk Extraction', 
    description: 'Retrieve a large set of leads for a specific state or category (max 100 per request).'
  })
  @ApiQuery({ name: 'state', required: false })
  @ApiQuery({ name: 'city', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 50, description: 'Results per page (max 100)' })
  @ApiQuery({ name: 'page', required: false, example: 1, description: 'Page number' })
  async getBulkLeads(
    @Query('state') state?: string,
    @Query('city') city?: string,
    @Query('category') category?: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit?: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
  ) {
    const safeLimit = Math.min(limit || 50, 100);
    return this.publicApiService.getBulkLeads(state, city, category, safeLimit, page);
  }

  @Get('leads/export')
  @ApiOperation({ 
    summary: 'Export to CSV',
    description: 'Download a CSV file containing leads matching the specified filters.'
  })
  @ApiQuery({ name: 'state', required: false })
  @ApiQuery({ name: 'category', required: false })
  async exportLeads(
    @Res() res: any,
    @Query('state') state?: string,
    @Query('category') category?: string,
  ) {
    const csv = await this.publicApiService.exportLeads(state, category);
    res.set('Content-Type', 'text/csv');
    res.set('Content-Disposition', `attachment; filename=leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    return res.send(csv);
  }
}

