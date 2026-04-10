import { Injectable } from '@nestjs/common';

@Injectable()
export class PlansService {
  getPlans() {
    return {
      free: { requests_per_day: 100 },
      pro: { requests_per_day: 2000 },
      ultra: { requests_per_day: 10000 },
    };
  }
}
