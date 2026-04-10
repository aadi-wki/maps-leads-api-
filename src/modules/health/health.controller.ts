import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@ApiTags('API Diagnostic')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'API Health Check' })
  async getHealth() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      version: '1.0'
    };
  }
}
