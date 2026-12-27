import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class QuoteItemDto {
  @ApiProperty({ example: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(20)
  quantity: number;
}

export class QuoteCheckoutDto {
  @ApiProperty({ type: [QuoteItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items: QuoteItemDto[];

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
