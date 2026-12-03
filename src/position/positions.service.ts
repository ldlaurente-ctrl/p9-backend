
import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

interface PositionRow extends RowDataPacket {
  id: number;
  positionCode: string;
  positionName: string;
  createdAt: Date;
}

@Injectable()
export class PositionsService {
  constructor(private databaseService: DatabaseService) {}

  // GET - Get all positions
  async findAll() {
    const [rows] = await this.databaseService.getPool().execute<PositionRow[]>(
      `SELECT
        id,
        position_code AS positionCode,
        position_name AS positionName,
        created_at AS createdAt
       FROM positions
       ORDER BY id ASC`
    );

    return rows;
  }

  // GET - Get one position
  async findById(id: number) {
    const [rows] = await this.databaseService.getPool().execute<PositionRow[]>(
      `SELECT
        id,
        position_code AS positionCode,
        position_name AS positionName,
        created_at AS createdAt
       FROM positions
       WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) {
      throw new NotFoundException('Position not found.');
    }

    return rows[0];
  }

  // POST - Create position
  async createPosition(positionCode: string, positionName: string) {
    const [result] = await this.databaseService.getPool().execute<ResultSetHeader>(
      `INSERT INTO positions (position_code, position_name)
       VALUES (?, ?)`,
      [positionCode, positionName]
    );

    return this.findById(result.insertId);
  }

  // PUT - Update position
  async updatePosition(
    id: number,
    body: { positionCode?: string; positionName?: string }
  ) {
    const current = await this.findById(id);

    const positionCode = body.positionCode ?? current.positionCode;
    const positionName = body.positionName ?? current.positionName;

    await this.databaseService.getPool().execute(
      `UPDATE positions
       SET position_code = ?, position_name = ?
       WHERE id = ?`,
      [positionCode, positionName, id]
    );

    return this.findById(id);
  }

  // DELETE - Remove position
  async deletePosition(id: number) {
    const [result] = await this.databaseService.getPool().execute<ResultSetHeader>(
      `DELETE FROM positions WHERE id = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      throw new NotFoundException('Position not found.');
    }

    return {
      message: 'Position deleted successfully.',
    };
  }
}
