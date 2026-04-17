import { IsString, IsNotEmpty, IsOptional, IsNumber, IsArray, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClassDto {
  @ApiProperty() @IsString() @IsNotEmpty() branchId: string;
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
  @ApiProperty() @IsString() @IsNotEmpty() section: string;
  @ApiProperty() @IsString() @IsNotEmpty() academicYear: string;
  @ApiPropertyOptional() @IsOptional() @IsString() classTeacherId?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsArray() subjectIds?: string[];
}
