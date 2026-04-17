import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransportService } from './transport.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@sms/shared';

@ApiTags('Transport')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('transport')
export class TransportController {
  constructor(private readonly service: TransportService) {}

  @Post('buses')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Add a bus' })
  createBus(@Body() dto: Record<string, unknown>) { return this.service.createBus(dto); }

  @Get('buses')
  @ApiOperation({ summary: 'List buses' })
  findBuses(@Query() pagination: PaginationDto) { return this.service.findBuses(pagination); }

  @Post('routes')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Create a route' })
  createRoute(@Body() dto: Record<string, unknown>) { return this.service.createRoute(dto); }

  @Get('routes')
  @ApiOperation({ summary: 'List routes' })
  findRoutes(@Query() pagination: PaginationDto) { return this.service.findRoutes(pagination); }

  @Post('routes/:routeId/assign/:studentId')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Assign student to a route' })
  assignStudent(@Param('routeId') routeId: string, @Param('studentId') studentId: string) {
    return this.service.assignStudent(routeId, studentId);
  }

  @Get('routes/:routeId/students')
  @ApiOperation({ summary: 'Get students on a route' })
  getRouteStudents(@Param('routeId') routeId: string) { return this.service.getRouteStudents(routeId); }
}
