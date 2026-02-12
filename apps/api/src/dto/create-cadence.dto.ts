import { IsString, IsArray, ValidateNested, IsOptional, IsNumber, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class CadenceStepDto {
  @IsString()
  id!: string;

  @IsIn(['SEND_EMAIL', 'WAIT'])
  type!: 'SEND_EMAIL' | 'WAIT';

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsNumber()
  seconds?: number;
}

export class CreateCadenceDto {
  @IsString()
  name!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CadenceStepDto)
  steps!: CadenceStepDto[];
}
