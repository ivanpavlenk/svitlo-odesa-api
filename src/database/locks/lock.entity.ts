import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('locks')
export class LockEntity {
    @PrimaryColumn({ type: 'text' })
    key: string;

    @Column({ type: 'text', nullable: true })
    owner: string | null;

    @Column({ type: 'bigint', name: 'fencing_token' })
    fencingToken: string;

    @Column({ type: 'timestamptz', name: 'expires_at' })
    expiresAt: Date;
}
