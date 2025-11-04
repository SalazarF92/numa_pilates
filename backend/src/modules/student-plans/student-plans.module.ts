import { Module } from '@nestjs/common';
import { StudentPlansService } from './student-plans.service';
import { StudentPlansController } from './student-plans.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [StudentPlansService],
  controllers: [StudentPlansController],
  exports: [StudentPlansService],
})
export class StudentPlansModule {}
