import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }));

  const config = new DocumentBuilder()
    .setTitle('Conexa Movies API')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  for (const name of ['SignupDto', 'LoginDto', 'CreateMovieDto', 'UpdateMovieDto']) {
    const schema = document.components?.schemas?.[name];
    if (schema && !('$ref' in schema)) schema.additionalProperties = false;
  }
  const updateSchema = document.components?.schemas?.UpdateMovieDto;
  if (updateSchema && !('$ref' in updateSchema)) updateSchema.minProperties = 1;
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: '/docs/openapi.json' });

  await app.listen(Number(process.env.PORT ?? 3000));
}

void bootstrap();
