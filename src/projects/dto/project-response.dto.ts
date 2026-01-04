import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class ProjectResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'My Project' })
  name: string;

  @ApiProperty({ example: 'Project description', required: false })
  description: string;

  @ApiProperty({ type: UserResponseDto })
  owner: UserResponseDto;

  @ApiProperty({ type: [UserResponseDto], required: false })
  members?: UserResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
