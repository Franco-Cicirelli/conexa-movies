import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../users/user.entity';
import { CredentialsDto } from './credentials.dto';

export class SignupDto extends CredentialsDto {}

export class SignupResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'demo@example.com', format: 'email' })
  email!: string;

  @ApiProperty({ enum: [UserRole.User], example: UserRole.User })
  role!: UserRole.User;
}
