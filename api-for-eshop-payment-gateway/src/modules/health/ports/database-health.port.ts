export const databaseHealthPort = Symbol('databaseHealthPort');

export interface DatabaseHealthPort {
  ping(): Promise<void>;
}
