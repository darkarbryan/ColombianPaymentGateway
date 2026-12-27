import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { readDatabaseSsl } from './database-ssl';
import { loadEnv } from './load-env';
import { ChargeCode, ChargeValueType } from '../../modules/checkout/charge-codes';
import { seedIds } from './seed/seed-ids';

type Geography = {
  departments: { daneCode: string; name: string }[];
  cities: { daneCode: string; departmentDaneCode: string; name: string }[];
};

const cityDeliveryFees: Record<string, number> = {
  '11001': 800000,
  '05001': 900000,
  '76001': 1200000,
  '08001': 1100000,
};

/** Loads catalog, geography, taxes and one purchasable product. */
export async function runSeed(): Promise<void> {
  loadEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required');
  }

  const geography = readGeography();
  const client = new pg.Client({
    connectionString: url,
    ssl: readDatabaseSsl(url),
  });
  await client.connect();

  try {
    await client.query('BEGIN');
    await seedCatalog(client);
    await seedGateway(client);
    await seedTaxes(client);
    await seedGeography(client, geography);
    await seedDeliveryConfigs(client);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

function readGeography(): Geography {
  const candidates = [
    join(__dirname, 'seed', 'colombia-geography.json'),
    join(process.cwd(), 'src/shared/persistence/seed/colombia-geography.json'),
  ];
  const path = candidates.find((candidate) => existsSync(candidate));
  if (!path) {
    throw new Error('Geography seed file was not found');
  }
  return JSON.parse(readFileSync(path, 'utf8')) as Geography;
}

async function seedCatalog(client: pg.Client): Promise<void> {
  await client.query(
    `INSERT INTO category (id, name, description, is_active)
     VALUES ($1, $2, $3, true)
     ON CONFLICT (id) DO UPDATE
     SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, updated_at = now()`,
    [
      seedIds.categoryId,
      'Audio',
      'Dispositivos de audio para uso personal.',
    ],
  );

  await client.query(
    `INSERT INTO product (
       id, category_id, name, description, price_in_cents, currency, image_url, is_active
     ) VALUES ($1, $2, $3, $4, $5, 'COP', $6, true)
     ON CONFLICT (id) DO UPDATE
     SET category_id = EXCLUDED.category_id,
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         price_in_cents = EXCLUDED.price_in_cents,
         image_url = EXCLUDED.image_url,
         is_active = true,
         updated_at = now()`,
    [
      seedIds.productId,
      seedIds.categoryId,
      'Auriculares inalámbricos',
      'Auriculares Bluetooth con estuche de carga y cancelación de ruido.',
      11900000,
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    ],
  );

  await client.query(
    `INSERT INTO product_stock (product_id, available_stock, reserved_stock)
     VALUES ($1, 20, 0)
     ON CONFLICT (product_id) DO NOTHING`,
    [seedIds.productId],
  );
}

async function seedGateway(client: pg.Client): Promise<void> {
  await client.query(
    `INSERT INTO payment_gateway (id, name, description, is_active)
     VALUES ($1, $2, $3, true)
     ON CONFLICT (id) DO UPDATE
     SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, updated_at = now()`,
    [
      seedIds.paymentGatewayId,
      'Pasarela de pagos colombiana',
      'Pasarela usada para cobrar con tarjeta en el entorno de pruebas.',
    ],
  );

  await client.query(
    `INSERT INTO payment_gateway_configuration (
       id, payment_gateway_id, transaction_time_alive_seconds, is_active
     ) VALUES ($1, $2, 600, true)
     ON CONFLICT (id) DO UPDATE
     SET transaction_time_alive_seconds = 600, is_active = true, updated_at = now()`,
    [seedIds.paymentGatewayConfigurationId, seedIds.paymentGatewayId],
  );
}

async function seedTaxes(client: pg.Client): Promise<void> {
  const taxes = [
    [
      seedIds.vatTaxId,
      ChargeCode.vat,
      'IVA',
      'IVA incluido en el precio del producto.',
      ChargeValueType.percentage,
      1900,
      null,
    ],
    [
      seedIds.baseFeeTaxId,
      ChargeCode.baseFee,
      'Tarifa base',
      'Tarifa base del 1,5% sobre el subtotal.',
      ChargeValueType.percentage,
      150,
      null,
    ],
    [
      seedIds.deliveryFeeTaxId,
      ChargeCode.deliveryFee,
      'Tarifa de envío',
      'Tarifa de envío por defecto cuando la ciudad no tiene una propia.',
      ChargeValueType.fixed,
      1000000,
      'COP',
    ],
  ];

  for (const tax of taxes) {
    await client.query(
      `INSERT INTO taxes (id, code, name, description, value_type, default_value, currency, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true)
       ON CONFLICT (id) DO UPDATE
       SET code = EXCLUDED.code,
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           value_type = EXCLUDED.value_type,
           default_value = EXCLUDED.default_value,
           currency = EXCLUDED.currency,
           is_active = true,
           updated_at = now()`,
      [...tax],
    );
  }
}

async function seedGeography(
  client: pg.Client,
  geography: Geography,
): Promise<void> {
  await client.query(
    `INSERT INTO department (dane_code, name, is_active)
     SELECT dane_code, name, true
     FROM UNNEST($1::text[], $2::text[]) AS src(dane_code, name)
     ON CONFLICT (dane_code) DO UPDATE
     SET name = EXCLUDED.name, is_active = true, updated_at = now()`,
    [
      geography.departments.map((department) => department.daneCode),
      geography.departments.map((department) => department.name),
    ],
  );

  await client.query(
    `INSERT INTO city (department_id, dane_code, name, is_active)
     SELECT department.id, src.dane_code, src.name, true
     FROM UNNEST($1::text[], $2::text[], $3::text[]) AS src(dane_code, name, department_dane_code)
     INNER JOIN department ON department.dane_code = src.department_dane_code
     ON CONFLICT (dane_code) DO UPDATE
     SET name = EXCLUDED.name, is_active = true, updated_at = now()`,
    [
      geography.cities.map((city) => city.daneCode),
      geography.cities.map((city) => city.name),
      geography.cities.map((city) => city.departmentDaneCode),
    ],
  );
}

async function seedDeliveryConfigs(client: pg.Client): Promise<void> {
  for (const [daneCode, valueInCents] of Object.entries(cityDeliveryFees)) {
    await client.query(
      `INSERT INTO delivery_config (tax_id, city_id, value_in_cents, is_active)
       SELECT $1, city.id, $2, true
       FROM city
       WHERE city.dane_code = $3
         AND NOT EXISTS (
           SELECT 1 FROM delivery_config
           WHERE delivery_config.city_id = city.id AND delivery_config.is_active
         )`,
      [seedIds.deliveryFeeTaxId, valueInCents, daneCode],
    );
    await client.query(
      `UPDATE delivery_config
       SET value_in_cents = $1, tax_id = $2, updated_at = now()
       FROM city
       WHERE delivery_config.city_id = city.id
         AND city.dane_code = $3
         AND delivery_config.is_active`,
      [valueInCents, seedIds.deliveryFeeTaxId, daneCode],
    );
  }
}

if (process.argv[1]?.includes('run-seed')) {
  runSeed().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Seed failed');
    process.exitCode = 1;
  });
}
