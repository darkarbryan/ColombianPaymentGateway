import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CityEntity } from '../../../geography/adapters/persistence/city.entity';
import { DepartmentEntity } from '../../../geography/adapters/persistence/department.entity';
import { ProductEntity } from '../../../products/adapters/persistence/product.entity';
import type {
  QuoteCity,
  QuoteProduct,
  QuoteReaderPort,
} from '../../ports/quote-reader.port';
import { ChargeCode } from '../../charge-codes';
import type { Charge } from '../../services/calculate-quote';
import { DeliveryConfigEntity } from './delivery-config.entity';
import { TaxEntity } from './tax.entity';

@Injectable()
export class TypeormQuoteReaderAdapter implements QuoteReaderPort {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
    @InjectRepository(CityEntity)
    private readonly cities: Repository<CityEntity>,
    @InjectRepository(DepartmentEntity)
    private readonly departments: Repository<DepartmentEntity>,
    @InjectRepository(TaxEntity)
    private readonly taxes: Repository<TaxEntity>,
    @InjectRepository(DeliveryConfigEntity)
    private readonly deliveryConfigs: Repository<DeliveryConfigEntity>,
  ) {}

  async findActiveProduct(productId: string): Promise<QuoteProduct | null> {
    const product = await this.products.findOne({
      where: { id: productId, isActive: true },
    });
    if (!product) {
      return null;
    }
    return {
      id: product.id,
      name: product.name,
      priceInCents: product.priceInCents,
      currency: product.currency.trim(),
    };
  }

  async findActiveCity(query: {
    cityId?: string;
    cityDaneCode?: string;
  }): Promise<QuoteCity | null> {
    const city = await this.cities.findOne({
      where: query.cityId
        ? { id: query.cityId, isActive: true }
        : { daneCode: query.cityDaneCode, isActive: true },
    });
    if (!city) {
      return null;
    }
    const department = await this.departments.findOne({
      where: { id: city.departmentId, isActive: true },
    });
    if (!department) {
      return null;
    }
    return {
      id: city.id,
      name: city.name,
      departmentName: department.name,
    };
  }

  async listActiveCharges(): Promise<Charge[]> {
    const rows = await this.taxes.find({ where: { isActive: true } });
    return rows.map((row) => ({
      code: row.code,
      valueType: row.valueType,
      defaultValue: row.defaultValue,
    }));
  }

  async findActiveDeliveryTaxId(): Promise<string | null> {
    const tax = await this.taxes.findOne({
      where: { code: ChargeCode.deliveryFee, isActive: true },
    });
    return tax?.id ?? null;
  }

  async findActiveDeliveryFee(
    cityId: string,
    deliveryTaxId: string,
  ): Promise<number | null> {
    const config = await this.deliveryConfigs.findOne({
      where: { cityId, taxId: deliveryTaxId, isActive: true },
    });
    return config?.valueInCents ?? null;
  }
}
