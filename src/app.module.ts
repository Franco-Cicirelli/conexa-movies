import { Module, ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { jwtConfig } from './auth/jwt.config';
import { databaseOptions } from './database/database-options';
import { MoviesModule } from './movies/movies.module';
import { ObservabilityModule } from './observability/observability.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [jwtConfig] }),
    TypeOrmModule.forRootAsync({ useFactory: databaseOptions }),
    AuthModule,
    MoviesModule,
    ObservabilityModule,
  ],
  providers: [{
    provide: APP_PIPE,
    useFactory: () => new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  }],
})
export class AppModule {}
