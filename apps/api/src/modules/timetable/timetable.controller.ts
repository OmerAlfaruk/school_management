import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TimetableService } from './timetable.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@sms/shared';

@ApiTags('Timetable')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('timetables')
export class TimetableController {
  constructor(private readonly service: TimetableService) {}

  @Post('validate')
  @ApiOperation({ summary: 'Validate timetable slots for conflicts (dry-run)' })
  validate(@Body('slots') slots: Parameters<TimetableService['validate']>[0]) {
    return this.service.validate(slots);
  }

  @Post()
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Create timetable for a class' })
  create(@Body() dto: Parameters<TimetableService['create']>[0]) { return this.service.create(dto); }

  @Get('class/:classId')
  @ApiOperation({ summary: 'Get timetable for a class' })
  findByClass(@Param('classId') classId: string, @Query('academicYear') academicYear: string) {
    return this.service.findByClass(classId, academicYear);
  }

  @Get('teacher/:teacherId')
  @ApiOperation({ summary: 'Get all timetable slots for a teacher' })
  findByTeacher(@Param('teacherId') teacherId: string) { return this.service.findByTeacher(teacherId); }

  @Put(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Update timetable slots' })
  update(@Param('id') id: string, @Body('slots') slots: Parameters<TimetableService['update']>[1]) {
    return this.service.update(id, slots);
  }
}
