import { Injectable } from '@nestjs/common';
import { argon2id, hash } from 'argon2';
import { UserRole } from '../users/user.entity';
import { UsersRepository } from '../users/users.repository';
import { SignupDto, SignupResponseDto } from './dto/signup.dto';

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersRepository) {}

  async signup({ email, password }: SignupDto): Promise<SignupResponseDto> {
    const passwordHash = await hash(password, { type: argon2id });
    const user = await this.users.createRegularUser(email, passwordHash);
    return { id: user.id, email: user.email, role: UserRole.User };
  }
}
