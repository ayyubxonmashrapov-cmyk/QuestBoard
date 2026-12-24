import { NestFactory } from '@nestjs/core';
import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';

import { AppModule } from './app.module';
import { env } from './core';

export class AppService {
  static async main(): Promise<void> {
    const app = await NestFactory.create(AppModule);

    // Global validation
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    // Swagger configuration
    const config = new DocumentBuilder()
      .setTitle('QuestBoard API')
      .setDescription('REST API documentation for QuestBoard')
      .setVersion('1.0')

      // Base URL
      .addServer(`http://localhost:${env.PORT}`, 'Local Development')

      // JWT Authentication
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

    SwaggerModule.setup('docs', app, document, {
      jsonDocumentUrl: 'docs-json',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });

    // Start application
    await app.listen(env.PORT);

    console.log(`Server: http://localhost:${env.PORT}`);
    console.log(`Swagger: http://localhost:${env.PORT}/docs`);
    console.log(`OpenAPI JSON: http://localhost:${env.PORT}/docs-json`);
  }
}