import { Transform, Type } from 'class-transformer';
import {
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

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeEmail({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class CheckoutCustomerDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  fullName: string;

  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(180)
  email: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  phoneNumber: string;

  @IsIn(legalIdTypes)
  legalIdType: (typeof legalIdTypes)[number];

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  legalId: string;
}

export class CheckoutDeliveryDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  recipientName: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  addressLine1: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(180)
  addressLine2?: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  phoneNumber: string;

  @IsOptional()
  @IsUUID()
  cityId?: string;

  @IsOptional()
  @Matches(/^\d{5}$/)
  cityDaneCode?: string;
}

export class CreateCheckoutDto {
  @IsUUID()
  orderRequestKey: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items: QuoteItemDto[];

  @ValidateNested()
  @Type(() => CheckoutCustomerDto)
  customer: CheckoutCustomerDto;

  @ValidateNested()
  @Type(() => CheckoutDeliveryDto)
  delivery: CheckoutDeliveryDto;
}
