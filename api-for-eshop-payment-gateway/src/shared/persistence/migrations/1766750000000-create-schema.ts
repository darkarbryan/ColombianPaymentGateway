import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Creates the checkout schema, constraints and indexes. */
export class CreateSchema1766750000000 implements MigrationInterface {
  name = 'CreateSchema1766750000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    await queryRunner.query(`
      CREATE TABLE category (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL UNIQUE,
        description text,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE product (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        category_id uuid NOT NULL REFERENCES category(id),
        name varchar(160) NOT NULL,
        description text NOT NULL,
        price_in_cents bigint NOT NULL CHECK (price_in_cents >= 0),
        currency char(3) NOT NULL,
        image_url text NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE product_stock (
        product_id uuid PRIMARY KEY REFERENCES product(id),
        available_stock integer NOT NULL CHECK (available_stock >= 0),
        reserved_stock integer NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE payment_gateway (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL UNIQUE,
        description text,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE payment_gateway_configuration (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        payment_gateway_id uuid NOT NULL REFERENCES payment_gateway(id),
        transaction_time_alive_seconds integer NOT NULL DEFAULT 600
          CHECK (transaction_time_alive_seconds > 0),
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX payment_gateway_configuration_one_active
      ON payment_gateway_configuration (payment_gateway_id)
      WHERE is_active
    `);

    await queryRunner.query(`
      CREATE TABLE customer (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name varchar(160) NOT NULL,
        email varchar(180) NOT NULL UNIQUE,
        phone_number varchar(30) NOT NULL,
        legal_id_type varchar(20) NOT NULL,
        legal_id varchar(40) NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id uuid NOT NULL REFERENCES customer(id),
        order_request_key uuid NOT NULL UNIQUE,
        status varchar(30) NOT NULL CHECK (status IN ('PENDING_PAYMENT', 'PAID', 'FAILED', 'EXPIRED')),
        currency char(3) NOT NULL,
        subtotal_in_cents bigint NOT NULL CHECK (subtotal_in_cents >= 0),
        base_fee_in_cents bigint NOT NULL CHECK (base_fee_in_cents >= 0),
        delivery_fee_in_cents bigint NOT NULL CHECK (delivery_fee_in_cents >= 0),
        tax_rate integer NOT NULL CHECK (tax_rate >= 0),
        tax_in_cents bigint NOT NULL CHECK (tax_in_cents >= 0),
        total_in_cents bigint NOT NULL CHECK (total_in_cents >= 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX orders_customer_id_idx ON orders (customer_id)`,
    );

    await queryRunner.query(`
      CREATE TABLE order_detail (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL REFERENCES orders(id),
        product_id uuid NOT NULL REFERENCES product(id),
        quantity integer NOT NULL CHECK (quantity > 0),
        product_name varchar(160) NOT NULL,
        unit_price_in_cents bigint NOT NULL CHECK (unit_price_in_cents >= 0),
        subtotal_in_cents bigint NOT NULL CHECK (subtotal_in_cents >= 0),
        tax_rate integer NOT NULL CHECK (tax_rate >= 0),
        tax_in_cents bigint NOT NULL CHECK (tax_in_cents >= 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (order_id, product_id)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX order_detail_order_id_idx ON order_detail (order_id)`,
    );

    await queryRunner.query(`
      CREATE TABLE department (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        dane_code char(2) NOT NULL UNIQUE,
        name varchar(120) NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE city (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        department_id uuid NOT NULL REFERENCES department(id),
        dane_code char(5) NOT NULL UNIQUE,
        name varchar(120) NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (department_id, name)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE taxes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(40) NOT NULL UNIQUE,
        name varchar(120) NOT NULL,
        description text NOT NULL,
        value_type varchar(20) NOT NULL CHECK (value_type IN ('FIXED', 'PERCENTAGE', 'PER_QUANTITY')),
        default_value bigint NOT NULL CHECK (default_value >= 0),
        currency char(3),
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE delivery_config (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tax_id uuid NOT NULL REFERENCES taxes(id),
        city_id uuid NOT NULL REFERENCES city(id),
        value_in_cents bigint NOT NULL CHECK (value_in_cents >= 0),
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX delivery_config_one_active_per_city
      ON delivery_config (city_id)
      WHERE is_active
    `);

    await queryRunner.query(`
      CREATE TABLE delivery (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL UNIQUE REFERENCES orders(id),
        city_id uuid NOT NULL REFERENCES city(id),
        city_name varchar(120) NOT NULL,
        department_name varchar(120) NOT NULL,
        recipient_name varchar(160) NOT NULL,
        address_line_1 varchar(180) NOT NULL,
        address_line_2 varchar(180),
        phone_number varchar(30) NOT NULL,
        delivery_fee_in_cents bigint NOT NULL CHECK (delivery_fee_in_cents >= 0),
        status varchar(20) NOT NULL CHECK (status IN ('PENDING', 'ASSIGNED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE payment (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL REFERENCES orders(id),
        payment_gateway_configuration_id uuid NOT NULL REFERENCES payment_gateway_configuration(id),
        reference varchar(64) NOT NULL UNIQUE,
        gateway_transaction_id varchar(80) UNIQUE,
        amount_in_cents bigint NOT NULL CHECK (amount_in_cents >= 0),
        currency char(3) NOT NULL,
        status varchar(20) NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR', 'EXPIRED')),
        status_message text,
        payment_method_type varchar(40),
        expires_at timestamptz NOT NULL,
        finalized_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX payment_status_expires_at_idx ON payment (status, expires_at)`,
    );
    await queryRunner.query(`
      CREATE UNIQUE INDEX payment_one_approved_per_order
      ON payment (order_id)
      WHERE status = 'APPROVED'
    `);

    await queryRunner.query(`
      CREATE TABLE application_error (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        correlation_id varchar(80) NOT NULL,
        operation varchar(160) NOT NULL,
        internal_code varchar(80) NOT NULL,
        message text NOT NULL,
        detail text NOT NULL,
        payment_reference varchar(64),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX application_error_correlation_id_idx ON application_error (correlation_id)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS application_error`);
    await queryRunner.query(`DROP TABLE IF EXISTS payment`);
    await queryRunner.query(`DROP TABLE IF EXISTS delivery`);
    await queryRunner.query(`DROP TABLE IF EXISTS delivery_config`);
    await queryRunner.query(`DROP TABLE IF EXISTS taxes`);
    await queryRunner.query(`DROP TABLE IF EXISTS city`);
    await queryRunner.query(`DROP TABLE IF EXISTS department`);
    await queryRunner.query(`DROP TABLE IF EXISTS order_detail`);
    await queryRunner.query(`DROP TABLE IF EXISTS orders`);
    await queryRunner.query(`DROP TABLE IF EXISTS customer`);
    await queryRunner.query(`DROP TABLE IF EXISTS payment_gateway_configuration`);
    await queryRunner.query(`DROP TABLE IF EXISTS payment_gateway`);
    await queryRunner.query(`DROP TABLE IF EXISTS product_stock`);
    await queryRunner.query(`DROP TABLE IF EXISTS product`);
    await queryRunner.query(`DROP TABLE IF EXISTS category`);
  }
}
