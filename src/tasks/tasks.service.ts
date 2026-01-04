import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { Project } from '../projects/entities/project.entity';
import { User } from '../users/entities/user.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { TaskStatus } from './enums/task-status.enum';
import { Role } from '../users/enums/role.enum';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectRepository(Project)
    private projectsRepository: Repository<Project>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(
    projectId: string,
    createTaskDto: CreateTaskDto,
    user: User,
  ): Promise<Task> {
    const project = await this.projectsRepository.findOne({
      where: { id: projectId },
      relations: ['owner', 'members'],
      withDeleted: false,
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    // Check if user has access to the project
    const hasAccess =
      project.owner.id === user.id ||
      project.members.some((member) => member.id === user.id) ||
      user.role === Role.ADMIN;

    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this project');
    }

    const task = this.tasksRepository.create({
      ...createTaskDto,
      project,
      status: createTaskDto.status || TaskStatus.TODO,
      dueDate: createTaskDto.dueDate ? new Date(createTaskDto.dueDate) : null,
    });

    if (createTaskDto.assigneeId) {
      const assignee = await this.usersRepository.findOne({
        where: { id: createTaskDto.assigneeId },
      });
      if (!assignee) {
        throw new NotFoundException(
          `User with ID ${createTaskDto.assigneeId} not found`,
        );
      }
      task.assignee = assignee;
    }

    return this.tasksRepository.save(task);
  }

  async findAll(projectId: string, query: TaskQueryDto, user: User) {
    const project = await this.projectsRepository.findOne({
      where: { id: projectId },
      relations: ['owner', 'members'],
      withDeleted: false,
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    // Check if user has access to the project
    const hasAccess =
      project.owner.id === user.id ||
      project.members.some((member) => member.id === user.id) ||
      user.role === Role.ADMIN;

    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this project');
    }

    const {
      page = 1,
      limit = 10,
      status,
      assigneeId,
      dueBefore,
      dueAfter,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const skip = (page - 1) * limit;

    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .where('task.projectId = :projectId', { projectId })
      .andWhere('task.deletedAt IS NULL');

    // Status filter
    if (status) {
      const statusArray = Array.isArray(status) ? status : [status];
      queryBuilder.andWhere('task.status IN (:...statuses)', {
        statuses: statusArray,
      });
    }

    // Assignee filter
    if (assigneeId) {
      queryBuilder.andWhere('task.assigneeId = :assigneeId', { assigneeId });
    }

    // Due date filters
    if (dueBefore) {
      queryBuilder.andWhere('task.dueDate <= :dueBefore', {
        dueBefore: new Date(dueBefore),
      });
    }

    if (dueAfter) {
      queryBuilder.andWhere('task.dueDate >= :dueAfter', {
        dueAfter: new Date(dueAfter),
      });
    }

    // Search filter
    if (search) {
      queryBuilder.andWhere(
        '(task.title ILIKE :search OR task.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Sorting
    queryBuilder.orderBy(`task.${sortBy}`, sortOrder);

    // Pagination
    queryBuilder.skip(skip).take(limit);

    const [tasks, total] = await queryBuilder.getManyAndCount();

    return {
      data: tasks,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, user: User): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: ['project', 'project.owner', 'project.members', 'assignee'],
      withDeleted: false,
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Check if user has access to the project
    const hasAccess =
      task.project.owner.id === user.id ||
      task.project.members.some((member) => member.id === user.id) ||
      user.role === Role.ADMIN;

    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this task');
    }

    return task;
  }

  async update(
    id: string,
    updateTaskDto: UpdateTaskDto,
    user: User,
  ): Promise<Task> {
    const task = await this.findOne(id, user);

    Object.assign(task, {
      ...updateTaskDto,
      dueDate: updateTaskDto.dueDate
        ? new Date(updateTaskDto.dueDate)
        : task.dueDate,
    });

    if (updateTaskDto.assigneeId) {
      const assignee = await this.usersRepository.findOne({
        where: { id: updateTaskDto.assigneeId },
      });
      if (!assignee) {
        throw new NotFoundException(
          `User with ID ${updateTaskDto.assigneeId} not found`,
        );
      }
      task.assignee = assignee;
    } else if (updateTaskDto.assigneeId === null) {
      task.assignee = null;
      task.assigneeId = null;
    }

    return this.tasksRepository.save(task);
  }

  async remove(id: string, user: User): Promise<void> {
    await this.findOne(id, user); // Check access
    await this.tasksRepository.softDelete(id);
  }
}
