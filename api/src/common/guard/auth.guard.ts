
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';


import { type Request } from 'express';
import { AccessTokenPayload } from '../interface';

import { PrismaService } from '../../core/database/prisma.service';
import { Token } from '../../infrastructure/lib/Token';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
  const request = context
    .switchToHttp()
    .getRequest<Request & { user: AccessTokenPayload }>();
    

    const authorization = request.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Access token is required',
      );
    }

    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      throw new UnauthorizedException(
        'Access token is required',
      );
    }

    // Verify JWT

    let payload: AccessTokenPayload;

    try {
      payload = Token.verifyAccessToken(accessToken);
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token',
      );
    }

    // Validate session

    const session = await this.prisma.session.findUnique({
      where: {
        id: payload.sid,
      },
      select: {
        id: true,
        userId: true,
        revokedAt: true,
        expiresAt: true,
      },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException(
        'Session is invalid or expired',
      );
    }

    // Attach authenticated user to request

    request.user = payload;

    return true;
  }
}
