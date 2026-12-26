import type { MigrationInterface, QueryRunner } from 'typeorm';

const tablesMissingActiveFlag = [
  'product_stock',
  'orders',
  'order_detail',
  'payment',
  'delivery',
  'application_error',
] as const;

/** Aligns every table with the shared base columns. */
export class AlignBaseEntity1766760000000 implements MigrationInterface {
  name = 'AlignBaseEntity1766760000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE product_stock
      ADD COLUMN id uuid NOT NULL DEFAULT gen_random_uuid()
    `);
    await queryRunner.query(
      `ALTER TABLE product_stock DROP CONSTRAINT product_stock_pkey`,
    );
    await queryRunner.query(
      `ALTER TABLE product_stock ADD CONSTRAINT product_stock_pkey PRIMARY KEY (id)`,
    );
    await queryRunner.query(`
      ALTER TABLE product_stock
      ADD CONSTRAINT product_stock_product_id_key UNIQUE (product_id)
    `);

    for (const table of tablesMissingActiveFlag) {
      await queryRunner.query(`
        ALTER TABLE ${table}
        ADD COLUMN is_active boolean NOT NULL DEFAULT true
      `);
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of tablesMissingActiveFlag) {
      await queryRunner.query(`ALTER TABLE ${table} DROP COLUMN is_active`);
    }

    await queryRunner.query(
      `ALTER TABLE product_stock DROP CONSTRAINT product_stock_product_id_key`,
    );
    await queryRunner.query(
      `ALTER TABLE product_stock DROP CONSTRAINT product_stock_pkey`,
    );
    await queryRunner.query(
      `ALTER TABLE product_stock ADD CONSTRAINT product_stock_pkey PRIMARY KEY (product_id)`,
    );
    await queryRunner.query(`ALTER TABLE product_stock DROP COLUMN id`);
  }
}
