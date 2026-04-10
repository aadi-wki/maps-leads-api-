import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiKeysService } from '../application/api-keys.service';
import { ApiKeyGuard } from '../../../common/guards/api-key.guard';
import { Public } from '../../../common/decorators/public.decorator';

@Controller('api-keys')
@UseGuards(ApiKeyGuard) // Secure this endpoint with the admin internal API key
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post('generate')
  @Public()
  async generateKey(@Body('planType') planType?: string, @Body('userId') userId?: number) {
    const key = await this.apiKeysService.generateKey(planType, userId);
    return {
      success: true,
      data: key
    };
  }
}
