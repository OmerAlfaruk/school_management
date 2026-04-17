import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@sms/shared';

@ApiTags('Inventory')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Post()
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Add an asset' })
  create(@Body() dto: Record<string, unknown>) { return this.service.create(dto); }

  @Get()
  @ApiOperation({ summary: 'List assets (branch-scoped)' })
  findAll(@CurrentUser() user: JwtPayload, @Query() pagination: PaginationDto, @Query('branchId') branchId?: string) {
    return this.service.findAll(user, pagination, branchId);
  }

  @Get('report')
  @ApiOperation({ summary: 'Asset report by branch/category/condition' })
  getReport(@Query('branchId') branchId?: string) { return this.service.getReport(branchId); }

  @Get(':id')
  @ApiOperation({ summary: 'Get asset by ID' })
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Put(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Update asset' })
  update(@Param('id') id: string, @Body() dto: Record<string, unknown>) {
    return this.service.update(id, dto);
  }

  @Post(':id/transfer')
  @Roles(UserRole.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Transfer asset to another branch' })
  transfer(@Param('id') id: string, @Body('branchId') branchId: string, @Body('reason') reason: string) {
    return this.service.transfer(id, branchId, reason);
  }

  @Delete(':id')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Deactivate asset' })
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
