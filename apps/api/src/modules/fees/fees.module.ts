import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FeesController } from './fees.controller';
import { FeesService } from './fees.service';
import { FeeStructure, FeeStructureSchema, FeePayment, FeePaymentSchema } from './schemas/fee.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FeeStructure.name, schema: FeeStructureSchema },
      { name: FeePayment.name, schema: FeePaymentSchema },
    ]),
  ],
  controllers: [FeesController],
  providers: [FeesService],
  exports: [FeesService, MongooseModule],
})
export class FeesModule {}
