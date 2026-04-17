import { IsString, IsNotEmpty, IsOptional, IsArray, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTeacherDto {
  @ApiProperty() @IsString() @IsNotEmpty() branchId: string;
  @ApiProperty() @IsString() @IsNotEmpty() userId: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() qualifications?: Record<string, unknown>[];
  @ApiPropertyOptional() @IsOptional() @IsArray() subjectIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsObject() salaryInfo?: Record<string, unknown>;
}
