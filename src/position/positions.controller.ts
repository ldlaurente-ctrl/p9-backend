
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';

import { PositionsService } from './positions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('positions')
@UseGuards(JwtAuthGuard)
export class PositionsController {
  constructor(private positionsService: PositionsService) {}

  // GET - Get all positions
  @Get()
  async getAll() {
    return this.positionsService.findAll();
  }

  // GET - Get one position
  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.positionsService.findById(+id);
  }

  // POST - Create position
  @Post()
  async create(
    @Body()
    body: {
      positionCode: string;
      positionName: string;
    },
  ) {
    return this.positionsService.createPosition(
      body.positionCode,
      body.positionName,
    );
  }

  // PUT - Update position
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() body: {
      positionCode?: string;
      positionName?: string;
    },
  ) {
    return this.positionsService.updatePosition(+id, body);
  }

  // DELETE - Remove position
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.positionsService.deletePosition(+id);
  }
}
