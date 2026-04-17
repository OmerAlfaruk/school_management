import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AssessmentsController } from './assessments.controller';
import { AssessmentsService } from './assessments.service';
import {
  Assessment, AssessmentSchema,
  Submission, SubmissionSchema,
  GradeConfig, GradeConfigSchema,
} from './schemas/assessment.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Assessment.name, schema: AssessmentSchema },
      { name: Submission.name, schema: SubmissionSchema },
      { name: GradeConfig.name, schema: GradeConfigSchema },
    ]),
  ],
  controllers: [AssessmentsController],
  providers: [AssessmentsService],
  exports: [AssessmentsService, MongooseModule],
})
export class AssessmentsModule {}
