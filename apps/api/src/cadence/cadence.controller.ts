import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import type { Cadence } from '@emailcadence/shared';
import { CreateCadenceDto } from '../dto/create-cadence.dto.js';
import { UpdateCadenceDto } from '../dto/update-cadence.dto.js';
import { StorageService } from '../storage/storage.service.js';

@Controller('cadences')
export class CadenceController {
  constructor(private readonly storageService: StorageService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateCadenceDto): Cadence {
    return this.storageService.createCadence(dto);
  }

  @Get()
  findAll(): Cadence[] {
    return this.storageService.getAllCadences();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Cadence {
    const cadence = this.storageService.getCadence(id);
    if (!cadence) {
      throw new NotFoundException('Cadence not found');
    }
    return cadence;
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCadenceDto,
  ): Cadence {
    const updated = this.storageService.updateCadence(id, dto);
    if (!updated) {
      throw new NotFoundException('Cadence not found');
    }
    return updated;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    const deleted = this.storageService.deleteCadence(id);
    if (!deleted) {
      throw new NotFoundException('Cadence not found');
    }
  }
}