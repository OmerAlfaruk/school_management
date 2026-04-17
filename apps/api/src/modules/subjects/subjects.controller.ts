import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SubjectsService } from './subjects.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@sms/shared';

@ApiTags('Subjects')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly service: SubjectsService) {}

  @Post()
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Create subject' })
  create(@Body() dto: { name: string; code: string; description?: string }) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List subjects' })
  findAll(@Query() pagination: PaginationDto) { return this.service.findAll(pagination); }

  @Get(':id')
  @ApiOperation({ summary: 'Get subject by ID' })
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Put(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Update subject' })
  update(@Param('id') id: string, @Body() dto: Partial<{ name: string; code: string; description: string }>) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Deactivate subject' })
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
