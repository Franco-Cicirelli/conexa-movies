import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User, UserRole } from './user.entity';

@Injectable()
export class UsersRepository {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  findForLogin(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async createRegularUser(email: string, passwordHash: string): Promise<User> {
    try {
      return await this.users.save(this.users.create({ email, passwordHash, role: UserRole.User }));
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const { code, constraint } = error.driverError as { code?: string; constraint?: string };
        if (code === '23505' && constraint === 'users_email_unique') {
          throw new ConflictException('Email already registered');
        }
      }
      throw error;
    }
  }
}
