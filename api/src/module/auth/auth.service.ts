import {
    Injectable,
    ConflictException,
    UnauthorizedException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';


import { PrismaService } from '../../core/database/prisma.service';
import { Crypto } from '../../infrastructure/lib/Crypt';
import { Token } from '../../infrastructure/lib/Token';


import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponse, SessionMetadata } from '../../common/interface';





@Injectable()
export class AuthService {
    constructor(private readonly prisma: PrismaService) { }

    private createTokenResponse(
        accessToken: string,
        refreshToken: string,
    ): AuthResponse {
        const payload = Token.verifyAccessToken(accessToken);

        return {
            accessToken,
            refreshToken,
            tokenType: 'Bearer',
            expiresIn: payload.exp - payload.iat,
        };
    }

    private async createSession(
        userId: string,
        metadata: SessionMetadata,
    ): Promise<AuthResponse> {
        const sessionId = randomUUID();
        const jti = randomUUID();

        const accessToken = Token.generateAccessToken(userId, sessionId);

        const refreshToken = Token.generateRefreshToken(
            userId,
            sessionId,
            jti,
        );

        const refreshPayload = Token.verifyRefreshToken(refreshToken);

        await this.prisma.$transaction(async (tx) => {
            await tx.session.create({
                data: {
                    id: sessionId,
                    userId,
                    expiresAt: new Date(refreshPayload.exp * 1000),
                    ipAddress: metadata.ipAddress,
                    userAgent: metadata.userAgent,
                },
            });

            await tx.refreshToken.create({
                data: {
                    jti,
                    tokenHash: Crypto.hashToken(refreshToken),
                    sessionId,
                    expiresAt: new Date(refreshPayload.exp * 1000),
                },
            });
        });

        return this.createTokenResponse(accessToken, refreshToken);
    }

    async register(
        dto: RegisterDto,
        metadata: SessionMetadata,
    ): Promise<AuthResponse> {
        const existingUser = await this.prisma.user.findFirst({
            where: {
                OR: [
                    { email: dto.email },
                    { username: dto.username },
                ],
            },
        });

        if (existingUser) {
            throw new ConflictException(
                'Email or username already exists',
            );
        }

        const passwordHash = await Crypto.hashPassword(dto.password);

        const user = await this.prisma.user.create({
            data: {
                email: dto.email,
                username: dto.username,
                password: passwordHash,
            },
        });

        return this.createSession(user.id, metadata);
    }

    async login(
        dto: LoginDto,
        metadata: SessionMetadata,
    ): Promise<AuthResponse> {
        const user = await this.prisma.user.findUnique({
            where: {
                email: dto.email,
            },
        });

        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const isPasswordValid = await Crypto.comparePassword(
            dto.password,
            user.password,
        );

        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        return this.createSession(user.id, metadata);
    }

    async refresh(refreshToken: string): Promise<AuthResponse> {
        let payload;

        try {
            payload = Token.verifyRefreshToken(refreshToken);
        } catch {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const tokenHash = Crypto.hashToken(refreshToken);

        const storedToken = await this.prisma.refreshToken.findUnique({
            where: {
                jti: payload.jti,
            },
            include: {
                session: true,
            },
        });

        if (
            !storedToken ||
            storedToken.tokenHash !== tokenHash ||
            storedToken.usedAt ||
            storedToken.revokedAt ||
            storedToken.session.revokedAt ||
            storedToken.session.expiresAt <= new Date() ||
            storedToken.expiresAt <= new Date()
        ) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const newJti = randomUUID();

        const newRefreshToken = Token.generateRefreshToken(
            payload.sub,
            payload.sid,
            newJti,
        );

        const newRefreshPayload =
            Token.verifyRefreshToken(newRefreshToken);

        const newAccessToken = Token.generateAccessToken(
            payload.sub,
            payload.sid,
        );

        try {
            await this.prisma.$transaction(async (tx) => {
                const result = await tx.refreshToken.updateMany({
                    where: {
                        id: storedToken.id,
                        usedAt: null,
                        revokedAt: null,
                    },
                    data: {
                        usedAt: new Date(),
                    },
                });

                if (result.count !== 1) {
                    throw new UnauthorizedException(
                        'Refresh token already used',
                    );
                }

                await tx.refreshToken.create({
                    data: {
                        jti: newJti,
                        tokenHash: Crypto.hashToken(newRefreshToken),
                        sessionId: payload.sid,
                        expiresAt: new Date(newRefreshPayload.exp * 1000),
                    },
                });
            });
        } catch (error) {
            if (error instanceof UnauthorizedException) {
                throw error;
            }

            throw error;
        }

        return this.createTokenResponse(
            newAccessToken,
            newRefreshToken,
        );
    }

    async logout(sessionId: string): Promise<{ message: string }> {
        await this.prisma.$transaction(async (tx) => {
            await tx.session.updateMany({
                where: {
                    id: sessionId,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });

            await tx.refreshToken.updateMany({
                where: {
                    sessionId,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });
        });

        return {
            message: 'Successfully logged out',
        };
    }

    async getMe(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: {
                id: userId,
            },
            select: {
                id: true,
                email: true,
                username: true,
                xp: true,
                createdAt: true,
                _count: {
                    select: {
                        quests: {
                            where: {
                                completed: true,
                            },
                        },
                    },
                },
            },
        });

        if (!user) {
            throw new UnauthorizedException('User not found');
        }

        return {
            id: user.id,
            email: user.email,
            username: user.username,
            xp: user.xp,
            completedQuests: user._count.quests,
            createdAt: user.createdAt,
        };
    }
}