
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  private get pool() {
    return this.db.getPool();
  }

  // CREATE USER
  async createUser(username: string, password: string, role = 'user') {
    // Check kung existing na ang username
    const existingUser = await this.findByUsername(username);

    if (existingUser) {
      throw new ConflictException('Username is already taken');
    }

    const hashed = await bcrypt.hash(password, 10);

    const [result] = await this.pool.execute<ResultSetHeader>(
      'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
      [username, hashed, role],
    );

    return {
      id: result.insertId,
      username,
      role,
    };
  }

  // FIND USER BY USERNAME
  async findByUsername(username: string) {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT id, username, password, role, refresh_token FROM users WHERE username = ?',
      [username],
    );

    return rows[0];
  }

  // FIND USER BY ID
  async findById(id: number) {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT id, username, role, created_at FROM users WHERE id = ?',
      [id],
    );

    if (!rows[0]) {
      throw new NotFoundException('User not found');
    }

    return rows[0];
  }

  // GET ALL USERS
  async findAll() {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT id, username, role, created_at FROM users',
    );

    return rows;
  }

  // UPDATE USER
  async updateUser(
    id: number,
    partial: {
      username?: string;
      password?: string;
      role?: string;
    },
  ) {
    const fields: string[] = [];
    const values: any[] = [];

    if (partial.username) {
      const existingUser = await this.findByUsername(partial.username);

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('Username is already taken');
      }

      fields.push('username = ?');
      values.push(partial.username);
    }

    if (partial.password) {
      const hashed = await bcrypt.hash(partial.password, 10);

      fields.push('password = ?');
      values.push(hashed);
    }

    if (partial.role) {
      fields.push('role = ?');
      values.push(partial.role);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    values.push(id);

    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

    await this.pool.execute(sql, values);

    return this.findById(id);
  }

  // DELETE USER
  async deleteUser(id: number) {
    const [res] = await this.pool.execute<ResultSetHeader>(
      'DELETE FROM users WHERE id = ?',
      [id],
    );

    return {
      affectedRows: res.affectedRows,
    };
  }

  // SET REFRESH TOKEN
  async setRefreshToken(id: number, refreshToken: string | null) {
    await this.pool.execute(
      'UPDATE users SET refresh_token = ? WHERE id = ?',
      [refreshToken, id],
    );
  }

  // FIND USER BY REFRESH TOKEN
  async findByRefreshToken(refreshToken: string) {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT id, username, role FROM users WHERE refresh_token = ?',
      [refreshToken],
    );

    return rows[0];
  }
}
