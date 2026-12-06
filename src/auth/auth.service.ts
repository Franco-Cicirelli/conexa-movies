import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { argon2id, hash, verify } from 'argon2';
import { UserRole } from '../users/user.entity';
import { UsersRepository } from '../users/users.repository';
import { SignupDto, SignupResponseDto } from './dto/signup.dto';
import { LoginDto, LoginResponseDto } from './dto/login.dto';
import { jwtConfig } from './jwt.config';

// Match the verification cost for unknown emails without using a real account.
const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$goiS3W4sFwFn+hHY4LiO/w$+jI3HYIr+ZXlZOURZhoHpntfuj2jb/tVCWDOHUJEYLY';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    @Inject(jwtConfig.KEY) private readonly config: ReturnType<typeof jwtConfig>,
  ) {}

  async signup({ email, password }: SignupDto): Promise<SignupResponseDto> {
    const passwordHash = await hash(password, { type: argon2id });
    const user = await this.users.createRegularUser(email, passwordHash);
    return { id: user.id, email: user.email, role: UserRole.User };
  }

  async login({ email, password }: LoginDto): Promise<LoginResponseDto> {
    const user = await this.users.findForLogin(email);
    const matches = await verify(user?.passwordHash ?? dummyHash, password);
    if (!user || !matches) throw new UnauthorizedException('Invalid credentials');

    const expiresIn = this.config.ttlSeconds;
    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role }, { expiresIn });
    return { accessToken, tokenType: 'Bearer', expiresIn };
  }
}
