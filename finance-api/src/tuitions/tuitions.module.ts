import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TuitionEntity } from './entities/tuition.entity';
import { TuitionsController } from './tuitions.controller';
import { TuitionsSeed } from './tuitions.seed';
import { TuitionsService } from './tuitions.service';

@Module({
  imports: [TypeOrmModule.forFeature([TuitionEntity])],
  controllers: [TuitionsController],
  providers: [TuitionsService, TuitionsSeed],
})
export class TuitionsModule {}
