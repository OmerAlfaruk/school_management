import { Controller, Post, Put, Get, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { BulkAttendanceDto, CorrectAttendanceDto, AttendanceReportDto } from './dto/attendance.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';
import { UserRole } from '@sms/shared';

@ApiTags('Attendance')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly service: AttendanceService) {}

  @Post('bulk')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Mark bulk attendance for a class' })
  markBulk(@Body() dto: BulkAttendanceDto, @CurrentUser() user: JwtPayload) {
    return this.service.markBulk(dto, user);
  }

  @Put(':id/correct')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Correct an attendance record' })
  correct(@Param('id') id: string, @Body() dto: CorrectAttendanceDto, @CurrentUser() user: JwtPayload) {
    return this.service.correct(id, dto, user);
  }

  @Get('report')
  @ApiOperation({ summary: 'Get attendance report with percentages' })
  getReport(@Query() dto: AttendanceReportDto) {
    return this.service.getReport(dto);
  }
}
