import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { User } from '../users/entities/user.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Role } from '../users/enums/role.enum';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private projectsRepository: Repository<Project>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(
    createProjectDto: CreateProjectDto,
    owner: User,
  ): Promise<Project> {
    const project = this.projectsRepository.create({
      ...createProjectDto,
      owner,
    });
    return this.projectsRepository.save(project);
  }

  async findAll(user: User): Promise<Project[]> {
    // Use query builder for complex OR condition with many-to-many relation
    const queryBuilder = this.projectsRepository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.owner', 'owner')
      .leftJoinAndSelect('project.members', 'members')
      .where('project.deletedAt IS NULL');

    // If user is ADMIN, return all projects
    if (user.role === Role.ADMIN) {
      return queryBuilder.getMany();
    }

    // Otherwise, return projects where user is owner or member
    queryBuilder.andWhere(
      '(project.ownerId = :userId OR members.id = :userId)',
      { userId: user.id },
    );

    return queryBuilder.getMany();
  }

  async findOne(id: string, user: User): Promise<Project> {
    const project = await this.projectsRepository.findOne({
      where: { id },
      relations: ['owner', 'members'],
      withDeleted: false,
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    // Check if user has access
    const hasAccess =
      project.owner.id === user.id ||
      project.members.some((member) => member.id === user.id) ||
      user.role === Role.ADMIN;

    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this project');
    }

    return project;
  }

  async update(
    id: string,
    updateProjectDto: UpdateProjectDto,
    user: User,
  ): Promise<Project> {
    const project = await this.findOne(id, user);

    // Only owner or ADMIN can update
    if (project.owner.id !== user.id && user.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Only project owner or admin can update the project',
      );
    }

    Object.assign(project, updateProjectDto);
    return this.projectsRepository.save(project);
  }

  async remove(id: string, user: User): Promise<void> {
    const project = await this.findOne(id, user);

    // Only owner or ADMIN can delete
    if (project.owner.id !== user.id && user.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Only project owner or admin can delete the project',
      );
    }

    await this.projectsRepository.softDelete(id);
  }

  async addMember(
    projectId: string,
    userId: string,
    currentUser: User,
  ): Promise<Project> {
    const project = await this.findOne(projectId, currentUser);

    // Only owner or ADMIN can add members
    if (
      project.owner.id !== currentUser.id &&
      currentUser.role !== Role.ADMIN
    ) {
      throw new ForbiddenException(
        'Only project owner or admin can add members',
      );
    }

    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Check if user is already a member
    if (project.members.some((member) => member.id === userId)) {
      throw new BadRequestException('User is already a member of this project');
    }

    // Check if user is the owner
    if (project.owner.id === userId) {
      throw new BadRequestException('Owner cannot be added as a member');
    }

    project.members.push(user);
    return this.projectsRepository.save(project);
  }

  async removeMember(
    projectId: string,
    userId: string,
    currentUser: User,
  ): Promise<Project> {
    const project = await this.findOne(projectId, currentUser);

    // Only owner or ADMIN can remove members
    if (
      project.owner.id !== currentUser.id &&
      currentUser.role !== Role.ADMIN
    ) {
      throw new ForbiddenException(
        'Only project owner or admin can remove members',
      );
    }

    project.members = project.members.filter((member) => member.id !== userId);
    return this.projectsRepository.save(project);
  }
}
