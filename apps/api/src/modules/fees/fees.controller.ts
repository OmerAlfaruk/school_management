import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { FeesService, CreateFeeStructureDto, RecordPaymentDto, ApplyDiscountDto, ApplyFineDto } from './fees.service';
import { PaymentMethod } from './schemas/fee.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@sms/shared';

@ApiTags('Fees')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('fees')
export class FeesController {
  constructor(private readonly service: FeesService) {}

  /* ─── FEE STRUCTURES ─────────────────────────────────────── */

  @Post('structures')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Create fee structure for a class' })
  createStructure(@Body() dto: CreateFeeStructureDto) {
    return this.service.createStructure(dto);
  }

  @Get('structures')
  @ApiOperation({ summary: 'List fee structures' })
  findStructures(@Query() pagination: PaginationDto, @Query('branchId') branchId?: string) {
    return this.service.findStructures(pagination, branchId);
  }

  @Get('structures/:id')
  @ApiOperation({ summary: 'Get fee structure by ID' })
  findOneStructure(@Param('id') id: string) {
    return this.service.findOneStructure(id);
  }

  /* ─── PAYMENTS ───────────────────────────────────────────── */

  @Post('payments/initialize')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Initialize payment record for a student' })
  @ApiBody({ schema: { properties: { studentId: { type: 'string' }, feeStructureId: { type: 'string' } } } })
  initializePayment(
    @Body('studentId') studentId: string,
    @Body('feeStructureId') feeStructureId: string,
  ) {
    return this.service.initializePayment(studentId, feeStructureId);
  }

  @Post('payments/record')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Record a payment for a specific fee category' })
  recordPayment(@Body() dto: RecordPaymentDto) {
    return this.service.recordPayment(dto);
  }

  @Put('payments/:id/discount')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Apply discount to a payment record' })
  applyDiscount(@Param('id') id: string, @Body() body: { discount: number; reason: string }) {
    return this.service.applyDiscount({ paymentId: id, ...body });
  }

  @Put('payments/:id/fine')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Apply manual fine to a payment record' })
  applyFine(@Param('id') id: string, @Body() body: { amount: number; reason: string }) {
    return this.service.applyFine({ paymentId: id, ...body });
  }

  @Post('payments/apply-overdue-fines')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Auto-apply overdue fines to all late payments' })
  applyOverdueFines(@Body('fineRatePercent') fineRatePercent?: number) {
    return this.service.applyOverdueFines(fineRatePercent);
  }

  @Get('students/:studentId/payments')
  @ApiOperation({ summary: 'Get payment history for a student' })
  getStudentPayments(@Param('studentId') studentId: string, @Query() pagination: PaginationDto) {
    return this.service.getStudentPayments(studentId, pagination);
  }

  /* ─── REPORTS ────────────────────────────────────────────── */

  @Get('report')
  @Roles(UserRole.SCHOOL_ADMIN, UserRole.BRANCH_ADMIN, UserRole.ACCOUNTANT)
  @ApiOperation({ summary: 'Financial report: revenue, unpaid students, monthly trend' })
  getReport(@Query('branchId') branchId?: string) {
    return this.service.getReport(branchId);
  }
}
