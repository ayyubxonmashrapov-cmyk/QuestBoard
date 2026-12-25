
import {
    Injectable,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Crypto } from '../../infrastructure/lib/Crypt';
import { UpdateUserDto } from './dto/update-user.dto';



@Injectable()
export class UsersService {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    async create(dto: CreateUserDto) {
        const existingUser = await this.prisma.user.findUnique({
            where: {
                email: dto.email,
            },
        });

        if (existingUser) {
            throw new ConflictException('Email already exists');
        }

        const hashedPassword = await Crypto.hashPassword(
            dto.password,
        );

        return this.prisma.user.create({
            data: {
                email: dto.email,
                username: dto.username,
                password: hashedPassword,
            },
            select: {
                id: true,
                email: true,
                username: true,
                xp: true,
                createdAt: true,
                updatedAt: true,
            },
        });
    }

    async findAll() {
        return this.prisma.user.findMany({
            select: {
                id: true,
                email: true,
                username: true,
                xp: true,
                createdAt: true,
                updatedAt: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findOne(id: string) {
        const user = await this.prisma.user.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                email: true,
                username: true,
                xp: true,
                createdAt: true,
                updatedAt: true,
                _count: {
                    select: {
                        quests: true,
                    },
                },
            },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        return user;
    }

    async update(
        id: string,
        dto: UpdateUserDto,
    ) {
        const user = await this.prisma.user.findUnique({
            where: {
                id,
            },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        if (dto.email && dto.email !== user.email) {
            const existingUser = await this.prisma.user.findUnique({
                where: {
                    email: dto.email,
                },
            });

            if (existingUser) {
                throw new ConflictException('Email already exists');
            }
        }

        const data: {
            email?: string;
            username?: string;
            password?: string;
        } = {};

        if (dto.email !== undefined) {
            data.email = dto.email;
        }

        if (dto.username !== undefined) {
            data.username = dto.username;
        }

        if (dto.password !== undefined) {
            data.password = await Crypto.hashPassword(dto.password);
        }

        return this.prisma.user.update({
            where: {
                id,
            },
            data,
            select: {
                id: true,
                email: true,
                username: true,
                xp: true,
                updatedAt: true,
            },
        });
    }

    async remove(id: string) {
        await this.findOne(id);

        await this.prisma.user.delete({
            where: {
                id,
            },
        });

        return {
            message: 'User deleted successfully',
        };
    }
}
