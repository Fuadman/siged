import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsOrder, FindOptionsWhere, IsNull } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';
import { UserResponseDto } from './dto/user-response.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existing = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const user = this.userRepository.create({
      ...createUserDto,
      authId: uuid(),
    });
    const saved = await this.userRepository.save(user);
    return this.mapToResponse(saved);
  }

  async findAll(filter: UserFilterDto): Promise<{ data: UserResponseDto[]; total: number }> {
    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const skip = (page - 1) * limit;

    const order: FindOptionsOrder<User> = {};
    type SortableUserField =
      | 'createdAt'
      | 'updatedAt'
      | 'firstName'
      | 'lastName'
      | 'email'
      | 'status'
      | 'lastLoginAt';

    const allowedSortFields: SortableUserField[] = [
      'createdAt',
      'updatedAt',
      'firstName',
      'lastName',
      'email',
      'status',
      'lastLoginAt',
    ];
    const requestedSortBy = (filter.sortBy as SortableUserField) || 'createdAt';
    const sortBy: SortableUserField = allowedSortFields.includes(requestedSortBy)
      ? requestedSortBy
      : 'createdAt';
    order[sortBy] = filter.sortOrder || 'DESC';

    const baseWhere: FindOptionsWhere<User> = { deletedAt: IsNull() };
    if (filter.status) {
      baseWhere.status = filter.status;
    }

    const where: FindOptionsWhere<User> | FindOptionsWhere<User>[] = filter.search
      ? [
          { ...baseWhere, firstName: Like(`%${filter.search}%`) },
          { ...baseWhere, lastName: Like(`%${filter.search}%`) },
          { ...baseWhere, email: Like(`%${filter.search}%`) },
        ]
      : baseWhere;

    const [users, total] = await this.userRepository.findAndCount({
      where: Array.isArray(where) ? where : [where],
      order,
      skip,
      take: limit,
      relations: ['userRoles', 'userRoles.role'],
    });

    return {
      data: users.map((u) => this.mapToResponse(u)),
      total,
    };
  }

  async findById(id: string): Promise<UserResponseDto> {
    const user = await this.userRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['userRoles', 'userRoles.role'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.mapToResponse(user);
  }

  async findByAuthId(authId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { authId, deletedAt: IsNull() },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email, deletedAt: IsNull() },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserResponseDto> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    Object.assign(user, updateUserDto);
    const updated = await this.userRepository.save(user);
    return this.mapToResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.userRepository.softRemove(user);
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.userRepository.update(id, { lastLoginAt: new Date() });
  }

  private mapToResponse(user: User): UserResponseDto {
    return {
      id: user.id,
      authId: user.authId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      status: user.status,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt,
    };
  }
}
