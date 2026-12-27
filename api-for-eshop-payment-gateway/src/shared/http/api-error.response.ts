import { ApiProperty } from '@nestjs/swagger';

/** Client-safe error body returned by every failed request. */
export class ApiErrorResponse {
  @ApiProperty({ example: 'NOT_FOUND' })
  code: string;

  @ApiProperty({ example: 'No encontramos lo que buscas.' })
  message: string;

  @ApiProperty({ example: '7c2f0d3a-6b1e-4c9a-9f21-2b8d4e6a1c90' })
  correlationId: string;
}
