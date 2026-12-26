import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  CityView,
  DepartmentView,
  GeographyReaderPort,
} from '../../ports/geography-reader.port';
import { CityEntity } from './city.entity';
import { DepartmentEntity } from './department.entity';

@Injectable()
export class TypeormGeographyReaderAdapter implements GeographyReaderPort {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departments: Repository<DepartmentEntity>,
    @InjectRepository(CityEntity)
    private readonly cities: Repository<CityEntity>,
  ) {}

  async listActiveDepartments(): Promise<DepartmentView[]> {
    const rows = await this.departments.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
    return rows.map((row) => this.toDepartment(row));
  }

  async findActiveDepartmentById(
    departmentId: string,
  ): Promise<DepartmentView | null> {
    const row = await this.departments.findOne({
      where: { id: departmentId, isActive: true },
    });
    return row ? this.toDepartment(row) : null;
  }

  async listActiveCities(departmentId: string): Promise<CityView[]> {
    const rows = await this.cities.find({
      where: { departmentId, isActive: true },
      order: { name: 'ASC' },
    });
    return rows.map((row) => ({
      id: row.id,
      daneCode: row.daneCode.trim(),
      name: row.name,
    }));
  }

  private toDepartment(row: DepartmentEntity): DepartmentView {
    return {
      id: row.id,
      daneCode: row.daneCode.trim(),
      name: row.name,
    };
  }
}
