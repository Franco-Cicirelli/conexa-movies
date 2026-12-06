import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { jwtConfig } from './auth/jwt.config';
import { databaseOptions } from './database/database-options';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [jwtConfig] }),
    TypeOrmModule.forRootAsync({ useFactory: databaseOptions }),
    AuthModule,
  ],
})
export class AppModule {}
