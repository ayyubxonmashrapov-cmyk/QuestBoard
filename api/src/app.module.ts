
import { Module } from '@nestjs/common';
import { PrismaModule } from './core/database/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './module/auth/auth.module';
import { CategoriesModule } from './module/category/category.module';
import { QuestsModule } from './module/quest/quest.module';
import { UsersModule } from './module/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    AuthModule,
    CategoriesModule,
    QuestsModule,
    UsersModule
  ],
})
export class AppModule {}
