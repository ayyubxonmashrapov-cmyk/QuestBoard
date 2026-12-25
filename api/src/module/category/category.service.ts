
import {
    Injectable,
    NotFoundException,
    ConflictException,
    BadRequestException,
} from '@nestjs/common';


import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class CategoriesService {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    async create(dto: CreateCategoryDto) {
        const existing = await this.prisma.category.findUnique({
            where: { name: dto.name },
        });

        if (existing) {
            throw new ConflictException('Category already exists');
        }

        return this.prisma.category.create({
            data: {
                name: dto.name,
            },
        });
    }

    async findAll() {
        return this.prisma.category.findMany({
            orderBy: {
                name: 'asc',
            },
            include: {
                _count: {
                    select: {
                        quests: true,
                    },
                },
            },
        });
    }

    async findOne(id: string) {
        const category = await this.prisma.category.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        quests: true,
                    },
                },
            },
        });

        if (!category) {
            throw new NotFoundException('Category not found');
        }

        return category;
    }

    async update(
        id: string,
        dto: UpdateCategoryDto,
    ) {
        await this.findOne(id);

        if (dto.name) {
            const existing = await this.prisma.category.findUnique({
                where: { name: dto.name },
            });

            if (existing && existing.id !== id) {
                throw new ConflictException('Category already exists');
            }
        }

        return this.prisma.category.update({
            where: { id },
            data: dto,
        });
    }

    async remove(id: string) {
        await this.findOne(id);

        try {
            await this.prisma.category.delete({
                where: { id },
            });
        } catch (error: any) {
            if (error.code === 'P2003') {
                throw new BadRequestException(
                    'Cannot delete category because quests use it',
                );
            }

            throw error;
        }

        return {
            message: 'Category deleted successfully',
        };
    }
}
