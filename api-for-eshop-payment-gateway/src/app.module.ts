import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';
import { CheckoutModule } from './modules/checkout/checkout.module';
import { GeographyModule } from './modules/geography/geography.module';
import { HealthModule } from './modules/health/health.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductsModule } from './modules/products/products.module';
import { validateEnv } from './shared/config/validate-env';
import { readDatabaseSsl } from './shared/persistence/database-ssl';
import { schemaMigrations } from './shared/persistence/migrations';
import { PersistenceModule } from './shared/persistence/persistence.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        ssl: readDatabaseSsl(configService.getOrThrow<string>('DATABASE_URL')),
        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: false,
        migrations: schemaMigrations,
        migrationsTableName: 'schema_migration',
        retryAttempts: 3,
      }),
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api-for-eshop-payment-gateway',
    }),
    PersistenceModule,
    HealthModule,
    ProductsModule,
    GeographyModule,
    CheckoutModule,
    PaymentsModule,
  ],
})
export class AppModule {}
