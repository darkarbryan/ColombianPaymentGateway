import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TypeormGeographyReaderAdapter } from './adapters/persistence/typeorm-geography-reader.adapter';
import { CityEntity } from './adapters/persistence/city.entity';
import { DepartmentEntity } from './adapters/persistence/department.entity';
import { ListDepartmentCitiesController } from './controllers/list-department-cities.controller';
import { ListDepartmentsController } from './controllers/list-departments.controller';
import { geographyReaderPort } from './ports/geography-reader.port';
import { ListDepartmentCitiesService } from './services/list-department-cities.service';
import { ListDepartmentsService } from './services/list-departments.service';

@Module({
  imports: [TypeOrmModule.forFeature([DepartmentEntity, CityEntity])],
  controllers: [ListDepartmentsController, ListDepartmentCitiesController],
  providers: [
    ListDepartmentsService,
    ListDepartmentCitiesService,
    {
      provide: geographyReaderPort,
      useClass: TypeormGeographyReaderAdapter,
    },
  ],
})
export class GeographyModule {}
