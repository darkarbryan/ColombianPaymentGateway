import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecordApplicationErrorService } from '../errors/record-application-error.service';
import { FriendlyExceptionFilter } from '../http/friendly-exception.filter';
import { ApplicationErrorEntity } from './application-error.entity';
import { applicationErrorPort } from './application-error.port';
import { TypeormApplicationErrorAdapter } from './typeorm-application-error.adapter';

@Module({
  imports: [TypeOrmModule.forFeature([ApplicationErrorEntity])],
  providers: [
    RecordApplicationErrorService,
    FriendlyExceptionFilter,
    {
      provide: applicationErrorPort,
      useClass: TypeormApplicationErrorAdapter,
    },
  ],
  exports: [FriendlyExceptionFilter, RecordApplicationErrorService],
})
export class PersistenceModule {}
