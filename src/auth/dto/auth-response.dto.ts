import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  access_token: string;

  @ApiProperty({
    example: {
      id: 'uuid',
      email: 'user@example.com',
      name: 'John Doe',
      role: 'USER',
    },
  })
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}
