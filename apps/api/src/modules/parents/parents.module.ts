import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ParentsController } from './parents.controller';
import { ParentsService } from './parents.service';
import { Parent, ParentSchema } from './schemas/parent.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Parent.name, schema: ParentSchema }])],
  controllers: [ParentsController],
  providers: [ParentsService],
  exports: [ParentsService, MongooseModule],
})
export class ParentsModule {}
