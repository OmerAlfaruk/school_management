import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AssessmentsService } from './assessments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole, AssessmentType, ExamType } from '@sms/shared';

@ApiTags('Assessments')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly service: AssessmentsService) {}

  /* ─── Grade Config ──────────────────────────────────────── */

  @Post('grade-config')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Set assessment weights (exam/assignment/quiz) and passing score' })
  upsertGradeConfig(@Body() dto: Parameters<AssessmentsService['upsertGradeConfig']>[0]) {
    return this.service.upsertGradeConfig(dto);
  }

  @Get('grade-config')
  @ApiOperation({ summary: 'Get grade config for a branch/year' })
  getGradeConfig(@Query('branchId') branchId: string, @Query('academicYear') academicYear: string) {
    return this.service.getGradeConfig(branchId, academicYear);
  }

  /* ─── CRUD ──────────────────────────────────────────────── */

  @Post()
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({
    summary: 'Create an assessment. type: exam|assignment|quiz. If exam, examType: test|mid|final is required.',
  })
  create(@Body() dto: Parameters<AssessmentsService['create']>[0]) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List assessments with optional filters' })
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query() pagination: PaginationDto,
    @Query('classId') classId?: string,
    @Query('subjectId') subjectId?: string,
    @Query('type') type?: AssessmentType,
    @Query('examType') examType?: ExamType,
    @Query('term') term?: string,
    @Query('academicYear') academicYear?: string,
  ) {
    return this.service.findAll(user, pagination, { classId, subjectId, type, examType, term, academicYear });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get assessment by ID' })
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Put(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Update assessment' })
  update(@Param('id') id: string, @Body() dto: Record<string, unknown>) {
    return this.service.update(id, dto as never);
  }

  @Put(':id/publish')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Publish assessment' })
  publish(@Param('id') id: string) { return this.service.publish(id); }

  @Delete(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Delete assessment' })
  remove(@Param('id') id: string) { return this.service.remove(id); }

  /* ─── Grading ───────────────────────────────────────────── */

  @Post(':id/grade')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Grade a single student — marks entered out of assessment maxMarks' })
  gradeSubmission(
    @Param('id') assessmentId: string,
    @Body() dto: { studentId: string; marksObtained: number; feedback?: string },
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.gradeSubmission({ assessmentId, ...dto, gradedBy: user.sub });
  }

  @Post(':id/grade/bulk')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Bulk grade all students for an assessment' })
  bulkGrade(
    @Param('id') assessmentId: string,
    @Body() body: { results: Array<{ studentId: string; marksObtained: number; feedback?: string }> },
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.bulkGrade(assessmentId, body.results, user.sub);
  }

  @Get(':id/analytics')
  @ApiOperation({ summary: 'Assessment analytics: avg, min, max, pass rate' })
  getAnalytics(@Param('id') id: string) { return this.service.getAssessmentAnalytics(id); }

  /* ─── Report Cards & Rankings ───────────────────────────── */

  @Get('report-card/term')
  @ApiOperation({
    summary: 'Term report card — each subject scored /100, term average, class rank',
  })
  getTermReportCard(
    @Query('studentId') studentId: string,
    @Query('classId') classId: string,
    @Query('term') term: string,
    @Query('academicYear') academicYear: string,
  ) {
    return this.service.getTermReportCard(studentId, classId, term, academicYear);
  }

  @Get('report-card/cumulative')
  @ApiOperation({
    summary: 'Cumulative report — all terms, overall average, cumulative class rank',
  })
  getCumulativeReport(
    @Query('studentId') studentId: string,
    @Query('classId') classId: string,
    @Query('academicYear') academicYear: string,
  ) {
    return this.service.getCumulativeReport(studentId, classId, academicYear);
  }

  @Get('ranking/class')
  @ApiOperation({ summary: 'Full class ranking for a term — sorted by average descending' })
  getClassRanking(
    @Query('classId') classId: string,
    @Query('term') term: string,
    @Query('academicYear') academicYear: string,
  ) {
    return this.service.getClassRanking(classId, term, academicYear);
  }
}
