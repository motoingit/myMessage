import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) { }

  @Get()
  async getHealth(@Res({ passthrough: true }) res: Response) {
    const report = await this.healthService.checkFullHealth();
    if (report.status === 'degraded') {
      res.status(503);
    }
    return report;
  }

  @Get('live')
  getLive() {
    return {
      status: 'alive',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  async getReady(@Res({ passthrough: true }) res: Response) {
    const report = await this.healthService.checkReadiness();
    if (report.status === 'not_ready') {
      res.status(503);
    }
    return report;
  }
}
