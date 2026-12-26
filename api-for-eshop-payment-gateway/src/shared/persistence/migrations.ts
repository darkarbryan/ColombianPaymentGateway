import { CreateSchema1766750000000 } from './migrations/1766750000000-create-schema';
import { AlignBaseEntity1766760000000 } from './migrations/1766760000000-align-base-entity';

/** Ordered schema migrations. The API never applies them by itself. */
export const schemaMigrations = [
  CreateSchema1766750000000,
  AlignBaseEntity1766760000000,
];
