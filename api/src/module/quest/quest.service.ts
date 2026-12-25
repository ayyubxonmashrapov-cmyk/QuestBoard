
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';


import { CreateQuestDto } from './dto/create-quest.dto';
import { UpdateQuestDto } from './dto/update-quest.dto';
import { QueryQuestDto } from './dto/query-quest.dto';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class QuestsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // CREATE

  async create(userId: string, dto: CreateQuestDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return this.prisma.quest.create({
      data: {
        ...dto,
        userId,
        xp: 10,
      },
      include: {
        category: true,
      },
    });
  }

  // FIND ALL

  async findAll(userId: string, query: QueryQuestDto) {
    const {
      completed,
      categoryId,
      search,
      page = 1,
      limit = 10,
    } = query;

    const where = {
      userId,
      ...(completed !== undefined && { completed }),
      ...(categoryId && { categoryId }),
      ...(search && {
        OR: [
          {
            title: {
              contains: search,
              mode: 'insensitive' as const,
            },
          },
          {
            description: {
              contains: search,
              mode: 'insensitive' as const,
            },
          },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.quest.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.quest.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // FIND ONE

  async findOne(userId: string, id: string) {
    const quest = await this.prisma.quest.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!quest) {
      throw new NotFoundException('Quest not found');
    }

    if (quest.userId !== userId) {
      throw new ForbiddenException(
        'You cannot access another user quest',
      );
    }

    return quest;
  }

  // UPDATE

  async update(
    userId: string,
    id: string,
    dto: UpdateQuestDto,
  ) {
    await this.findOne(userId, id);

    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
      }
    }

    return this.prisma.quest.update({
      where: { id },
      data: dto,
      include: {
        category: true,
      },
    });
  }

  // REMOVE

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);

    await this.prisma.quest.delete({
      where: { id },
    });

    return {
      message: 'Quest deleted successfully',
    };
  }

  // COMPLETE

  async complete(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const quest = await tx.quest.findUnique({
        where: { id },
      });

      if (!quest) {
        throw new NotFoundException('Quest not found');
      }

      if (quest.userId !== userId) {
        throw new ForbiddenException(
          'You cannot complete another user quest',
        );
      }

      const result = await tx.quest.updateMany({
        where: {
          id,
          userId,
          completed: false,
        },
        data: {
          completed: true,
        },
      });

      if (result.count === 0) {
        throw new BadRequestException(
          'Quest already completed',
        );
      }

      const user = await tx.user.update({
        where: { id: userId },
        data: {
          xp: {
            increment: quest.xp,
          },
        },
        select: {
          xp: true,
        },
      });

      return {
        message: 'Quest completed successfully',
        earnedXP: quest.xp,
        totalXP: user.xp,
      };
    });
  }
}
