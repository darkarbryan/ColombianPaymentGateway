export const applicationErrorPort = 'ApplicationErrorPort';

export type ApplicationErrorRecord = {
  correlationId: string;
  operation: string;
  internalCode: string;
  message: string;
  detail: string;
  paymentReference?: string | null;
};

export interface ApplicationErrorPort {
  save(record: ApplicationErrorRecord): Promise<void>;
}
