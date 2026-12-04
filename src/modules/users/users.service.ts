import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity.js';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
    ) {}

    async findById(id: string): Promise<UserEntity | null> {
        return this.userRepository.findOneBy({ id });
    }

    async findByGoogleId(
        googleId: string,
    ): Promise<UserEntity | null> {
        return this.userRepository.findOneBy({ googleId });
    }

    async findByEmail(
        email: string,
    ): Promise<UserEntity | null> {
        return this.userRepository.findOneBy({ email });
    }

    async create(
        data: Pick<UserEntity, 'googleId' | 'email' | 'name' | 'avatar'>,
    ): Promise<UserEntity> {
        const user = this.userRepository.create(data);

        return this.userRepository.save(user);
    }
}