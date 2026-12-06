import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { UserRole } from '../../users/user.entity';

export class SignupDto {
  @ApiProperty({ example: 'demo@example.com', format: 'email', maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'example-password', format: 'password', minLength: 8, maxLength: 128, writeOnly: true })
  @IsString()
  @Length(8, 128)
  password!: string;
}

export class SignupResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'demo@example.com', format: 'email' })
  email!: string;

  @ApiProperty({ enum: [UserRole.User], example: UserRole.User })
  role!: UserRole.User;
}
