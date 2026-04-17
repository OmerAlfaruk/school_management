import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CommunicationService } from './communication.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@sms/shared';

@ApiTags('Communication')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('communication')
export class CommunicationController {
  constructor(private readonly service: CommunicationService) {}

  @Post('announcements')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Create and send announcement' })
  createAnnouncement(@Body() dto: Record<string, unknown>, @CurrentUser() user: JwtPayload) {
    return this.service.createAnnouncement(dto, user);
  }

  @Get('announcements')
  @ApiOperation({ summary: 'List announcements (role-filtered)' })
  findAnnouncements(@CurrentUser() user: JwtPayload, @Query() pagination: PaginationDto) {
    return this.service.findAnnouncements(user, pagination);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'Get my notifications' })
  getMyNotifications(@CurrentUser() user: JwtPayload, @Query() pagination: PaginationDto) {
    return this.service.getMyNotifications(user.sub, pagination);
  }

  @Put('notifications/:id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  markRead(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.service.markRead(id, user.sub);
  }
}
