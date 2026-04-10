import { Module, Global } from '@nestjs/common';
import { PlansService } from './application/plans.service';

@Global()
@Module({
  providers: [PlansService],
  exports: [PlansService],
})
export class PlansModule {}
