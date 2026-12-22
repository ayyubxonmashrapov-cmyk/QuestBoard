import jwt, { SignOptions } from 'jsonwebtoken';

import { env } from '../../core';
import { AccessTokenPayload, RefreshTokenPayload } from '../../common/interface';


export class Token {
  private static getAccessSecret(): string {
    const secret = env.JWT.ACCESS_SECRET;

    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not defined');
    }

    return secret;
  }

  private static getRefreshSecret(): string {
    const secret = env.JWT.REFRESH_SECRET;

    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET is not defined');
    }

    return secret;
  }

  private static verify<T extends object>(
    token: string,
    secret: string,
    type: 'access' | 'refresh',
  ): T {
    const payload = jwt.verify(token, secret);

    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      payload.typ !== type ||
      typeof payload.sid !== 'string'
    ) {
      throw new Error('Invalid JWT payload');
    }

    if (type === 'refresh' && typeof payload.jti !== 'string') {
      throw new Error('Invalid refresh token payload');
    }

    return payload as T;
  }

  static generateAccessToken(
    userId: string,
    sessionId: string,
  ): string {
    return jwt.sign(
      {
        sub: userId,
        sid: sessionId,
        typ: 'access',
      },
      this.getAccessSecret(),
      {
        expiresIn: env.JWT.ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
      },
    );
  }

  static generateRefreshToken(
    userId: string,
    sessionId: string,
    jti: string,
  ): string {
    return jwt.sign(
      {
        sub: userId,
        sid: sessionId,
        jti,
        typ: 'refresh',
      },
      this.getRefreshSecret(),
      {
        expiresIn: env.JWT.REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
      },
    );
  }

  static verifyAccessToken(token: string): AccessTokenPayload {
    return this.verify<AccessTokenPayload>(
      token,
      this.getAccessSecret(),
      'access',
    );
  }

  static verifyRefreshToken(token: string): RefreshTokenPayload {
    return this.verify<RefreshTokenPayload>(
      token,
      this.getRefreshSecret(),
      'refresh',
    );
  }
}