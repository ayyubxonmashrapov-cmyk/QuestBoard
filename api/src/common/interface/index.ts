import { type Response } from "express";

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  typ: 'access';
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
  typ: 'refresh';
  iat: number;
  exp: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface SessionMetadata {
  ipAddress?: string;
  userAgent?: string;
}

export interface JwtPayload {
  sub: string;
  sid: string;
  iat?: number;
  exp?: number;
}