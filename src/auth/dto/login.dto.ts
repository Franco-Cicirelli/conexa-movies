import { ApiProperty } from '@nestjs/swagger';
import { CredentialsDto } from './credentials.dto';

export class LoginDto extends CredentialsDto {}

export class LoginResponseDto {
  @ApiProperty({ description: 'Signed JWT access token' })
  accessToken!: string;

  @ApiProperty({ enum: ['Bearer'], example: 'Bearer' })
  tokenType!: 'Bearer';

  @ApiProperty({ example: 900, type: 'integer', minimum: 1, description: 'Token lifetime in seconds' })
  expiresIn!: number;
}
