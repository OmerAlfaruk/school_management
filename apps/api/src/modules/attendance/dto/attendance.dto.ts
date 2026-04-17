import { IsString, IsNotEmpty, IsEnum, IsOptional, IsArray, IsDateString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceStatus } from '@sms/shared';

export class AttendanceEntryDto {
  @ApiProperty() @IsString() @IsNotEmpty() entityId: string;
  @ApiProperty({ enum: AttendanceStatus }) @IsEnum(AttendanceStatus) status: AttendanceStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() lateTimestamp?: string;
}

export class BulkAttendanceDto {
  @ApiProperty() @IsString() @IsNotEmpty() branchId: string;
  @ApiProperty() @IsString() @IsNotEmpty() classId: string;
  @ApiProperty() @IsDateString() date: string;
  @ApiProperty({ enum: ['student', 'teacher'] }) @IsEnum(['student', 'teacher']) type: string;
  @ApiProperty({ type: [AttendanceEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendanceEntryDto)
  entries: AttendanceEntryDto[];
}

export class CorrectAttendanceDto {
  @ApiProperty({ enum: AttendanceStatus }) @IsEnum(AttendanceStatus) status: AttendanceStatus;
  @ApiProperty() @IsString() @IsNotEmpty() correctionReason: string;
}

export class AttendanceReportDto {
  @ApiPropertyOptional() @IsOptional() @IsString() branchId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() classId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() entityId?: string;
  @ApiProperty() @IsDateString() fromDate: string;
  @ApiProperty() @IsDateString() toDate: string;
}
