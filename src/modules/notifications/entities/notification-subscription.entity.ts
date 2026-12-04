import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Unique,
    Index,
} from 'typeorm';

import { UserEntity } from '../../users/entities/user.entity.js';

@Entity('notification_subscriptions')
@Unique(['userId'])
export class NotificationSubscriptionEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    userId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user: UserEntity;

    @Index()
    @Column({ type: 'varchar', length: 10 })
    queue: string;

    @Column({
        type: 'smallint',
        array: true,
        default: '{}',
    })
    notifyBefore: (30 | 60 | 120)[];

    @Column({ type: 'boolean', default: true })
    notifyOnChange: boolean;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}