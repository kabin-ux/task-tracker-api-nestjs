import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '../enums/task-status.enum';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class TaskResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Complete project documentation' })
  title: string;

  @ApiProperty({
    example: 'Write comprehensive API documentation',
    required: false,
  })
  description: string;

  @ApiProperty({ enum: TaskStatus })
  status: TaskStatus;

  @ApiProperty({ example: '2024-12-31', required: false })
  dueDate: Date;

  @ApiProperty({ example: 'uuid' })
  projectId: string;

  @ApiProperty({ type: UserResponseDto, required: false })
  assignee?: UserResponseDto;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
