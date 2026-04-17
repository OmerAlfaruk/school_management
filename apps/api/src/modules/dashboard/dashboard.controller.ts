import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get dashboard summary (students, teachers, revenue, attendance)' })
  getSummary(@CurrentUser() user: JwtPayload, @Query('branchId') branchId?: string) {
    return this.service.getSummary(branchId ?? user.branchId);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get analytics (branch performance, unpaid fees, attendance trend)' })
  getAnalytics(@CurrentUser() user: JwtPayload, @Query('branchId') branchId?: string) {
    return this.service.getAnalytics(branchId ?? user.branchId);
  }
}
