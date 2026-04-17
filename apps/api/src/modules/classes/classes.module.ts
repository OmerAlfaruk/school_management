import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { SchoolClass, ClassSchema } from './schemas/class.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: SchoolClass.name, schema: ClassSchema }])],
  controllers: [ClassesController],
  providers: [ClassesService],
  exports: [ClassesService, MongooseModule],
})
export class ClassesModule {}
