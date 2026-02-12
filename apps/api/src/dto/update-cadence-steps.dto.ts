import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CadenceStepDto } from './create-cadence.dto.js';

export class UpdateCadenceStepsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CadenceStepDto)
  steps!: CadenceStepDto[];
}
