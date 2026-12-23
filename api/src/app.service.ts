import { NestFactory } from '@nestjs/core';

import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';

import { AppModule } from './app.module';
import { env } from './core';
import { ValidationPipe } from '@nestjs/common';

export class AppService {
  static async main(): Promise<void> {
    const app = await NestFactory.create(AppModule);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    const config = new DocumentBuilder()
      .setTitle('QuestBoard API')
      .setDescription('REST API documentation for QuestBoard')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          in: 'header',
        },
        'access-token',
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('docs', app, document);

    const PORT = env.PORT;

    await app.listen(PORT);

    console.log(`Server is running on port: ${PORT}`);
    console.log(`Swagger: http://localhost:${PORT}/docs`);
  }
}