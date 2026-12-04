import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Unique,
} from 'typeorm';

@Entity('schedules')
@Unique(['initiator', 'queue', 'date'])
export class ScheduleEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', length: 100 })
    initiator: string;

    @Column({ type: 'varchar', length: 10 })
    queue: string;

    @Column({ type: 'date' })
    date: string;

    @Column({ type: 'smallint', array: true })
    hours: number[];

    @Column({ type: 'varchar', length: 50 })
    status: string;

    @Column({ type: 'timestamptz', nullable: true })
    sourceUpdatedAt: Date | null;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}