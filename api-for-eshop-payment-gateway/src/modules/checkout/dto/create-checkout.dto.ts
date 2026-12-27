import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { QuoteItemDto } from './quote-checkout.dto';

const legalIdTypes = ['CC', 'CE', 'NIT', 'PP', 'TI', 'PPT'] as const;
const safeTextPattern = /^[^<>]+$/;
const phonePattern = /^\d{7,15}$/;
const legalIdPattern = /^[A-Za-z0-9-]{4,40}$/;

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeEmail({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class CheckoutCustomerDto {
  @ApiProperty({ example: 'Ana Perez' })
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  @Matches(safeTextPattern)
  fullName: string;

  @ApiProperty({ example: 'ana@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(180)
  email: string;

  @ApiProperty({ example: '3001234567' })
  @Transform(trimString)
  @IsString()
  @Matches(phonePattern)
  phoneNumber: string;

  @ApiProperty({ enum: legalIdTypes, example: 'CC' })
  @IsIn(legalIdTypes)
  legalIdType: (typeof legalIdTypes)[number];

  @ApiProperty({ example: '123456789' })
  @Transform(trimString)
  @IsString()
  @Matches(legalIdPattern)
  legalId: string;
}

export class CheckoutDeliveryDto {
  @ApiProperty({ example: 'Ana Perez' })
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  @Matches(safeTextPattern)
  recipientName: string;

  @ApiProperty({ example: 'Calle 1 # 2-3' })
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  @Matches(safeTextPattern)
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Apto 401' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(180)
  @Matches(/^[^<>]*$/)
  addressLine2?: string;

  @ApiProperty({ example: '3001234567' })
  @Transform(trimString)
  @IsString()
  @Matches(phonePattern)
  phoneNumber: string;

  @ApiPropertyOptional({
    example: '87692436-593e-4f31-874a-6a86591aa1ca',
    description: 'City id. Send cityId or cityDaneCode.',
  })
  @IsOptional()
  @IsUUID()
  cityId?: string;

  @ApiPropertyOptional({
    example: '11001',
    description: 'Five-digit DANE city code. Send cityId or cityDaneCode.',
  })
  @IsOptional()
  @Matches(/^\d{5}$/)
  cityDaneCode?: string;
}

export class CreateCheckoutDto {
  @ApiProperty({
    example: '11111111-1111-4111-8111-111111111111',
    description: 'Idempotency key for this purchase attempt.',
  })
  @IsUUID()
  orderRequestKey: string;

  @ApiProperty({ type: [QuoteItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items: QuoteItemDto[];

  @ApiProperty({ type: CheckoutCustomerDto })
  @ValidateNested()
  @Type(() => CheckoutCustomerDto)
  customer: CheckoutCustomerDto;

  @ApiProperty({ type: CheckoutDeliveryDto })
  @ValidateNested()
  @Type(() => CheckoutDeliveryDto)
  delivery: CheckoutDeliveryDto;
}
