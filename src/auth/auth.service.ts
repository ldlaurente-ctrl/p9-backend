
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, pass: string) {
    console.log('Login username:', username);

    const user = await this.usersService.findByUsername(username);

    console.log('User found:', !!user);

    if (!user) return null;

    console.log('Password hash exists:', !!user.password);

    const valid = await bcrypt.compare(pass, user.password);

    console.log('Password valid:', valid);

    if (valid) {
      return {
        id: user.id,
        username: user.username,
        role: user.role,
      };
    }

    return null;
  }

  async login(user: { id: number; username: string; role: string }) {
    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = jwt.sign(
      payload,
      process.env.JWT_REFRESH_TOKEN_SECRET || 'refresh_secret',
      {
        expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
      } as jwt.SignOptions,
    );

    await this.usersService.setRefreshToken(user.id, refreshToken);

    return { accessToken, refreshToken };
  }

  async logout(userId: number) {
    await this.usersService.setRefreshToken(userId, null);
    return { ok: true };
  }

  async refreshTokens(refreshToken: string) {
    try {
      const decoded: any = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_TOKEN_SECRET || 'refresh_secret',
      );

      const user = await this.usersService.findById(decoded.sub);

      if (!user) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const found = await this.usersService.findByRefreshToken(refreshToken);

      if (!found) {
        throw new UnauthorizedException('Invalid refresh token (not found)');
      }

      const payload = {
        sub: found.id,
        username: found.username,
        role: found.role,
      };

      const accessToken = this.jwtService.sign(payload);

      const newRefreshToken = jwt.sign(
        payload,
        process.env.JWT_REFRESH_TOKEN_SECRET || 'refresh_secret',
        {
          expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
        } as jwt.SignOptions,
      );

      await this.usersService.setRefreshToken(found.id, newRefreshToken);

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    } catch (err) {
      throw new UnauthorizedException('Could not refresh tokens');
    }
  }
}
