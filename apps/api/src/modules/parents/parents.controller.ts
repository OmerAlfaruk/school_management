import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ParentsService } from './parents.service';
import { CreateParentDto } from './dto/create-parent.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@sms/shared';

@ApiTags('Parents')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('parents')
export class ParentsController {
  constructor(private readonly service: ParentsService) {}

  @Post()
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Create parent profile' })
  create(@Body() dto: CreateParentDto) { return this.service.create(dto); }

  @Get()
  @ApiOperation({ summary: 'List all parents' })
  findAll(@Query() pagination: PaginationDto) { return this.service.findAll(pagination); }

  @Get(':id')
  @ApiOperation({ summary: 'Get parent by ID' })
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Get(':id/students')
  @ApiOperation({ summary: 'Get students linked to parent' })
  getStudents(@Param('id') id: string) { return this.service.getStudents(id); }

  @Post(':id/students/:studentId')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Link student to parent' })
  linkStudent(@Param('id') id: string, @Param('studentId') studentId: string) {
    return this.service.linkStudent(id, studentId);
  }

  @Put(':id/students/:studentId/unlink')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Unlink student from parent' })
  unlinkStudent(@Param('id') id: string, @Param('studentId') studentId: string) {
    return this.service.unlinkStudent(id, studentId);
  }

  @Put(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Update parent info' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateParentDto>) {
    return this.service.update(id, dto);
  }
}
