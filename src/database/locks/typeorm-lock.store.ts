import { Injectable } from '@nestjs/common';
import {
    LocksStorage,
    type LockAcquireResult,
    type LockStore,
} from '@nestjs/locks';
import { DataSource } from 'typeorm';

import { LockEntity } from './lock.entity.js';

const EXPIRES_IN = "clock_timestamp() + :ttl * interval '1 millisecond'";
const HELD_BY =
    'key = :key AND owner = :owner AND expires_at > clock_timestamp()';

@Injectable()
export class TypeOrmLockStore implements LockStore {
    constructor(
        private readonly dataSource: DataSource,
        storage: LocksStorage,
    ) {
        storage.registerSource(this);
    }

    async acquire(
        key: string,
        owner: string,
        ttl: number,
    ): Promise<LockAcquireResult> {
        const rows: { fencing_token: string }[] = await this.dataSource.query(
            `INSERT INTO locks (key, owner, fencing_token, expires_at)
             VALUES ($1, $2, nextval('locks_fencing_token_seq'), clock_timestamp() + $3 * interval '1 millisecond')
             ON CONFLICT (key) DO UPDATE SET
               owner = EXCLUDED.owner,
               fencing_token = greatest(nextval('locks_fencing_token_seq'), locks.fencing_token + 1),
               expires_at = clock_timestamp() + $3 * interval '1 millisecond'
             WHERE locks.owner IS NULL OR locks.expires_at <= clock_timestamp()
             RETURNING fencing_token`,
            [key, owner, ttl],
        );
        const [row] = rows;

        return row
            ? { acquired: true, fencingToken: Number(row.fencing_token) }
            : { acquired: false };
    }

    async renew(key: string, owner: string, ttl: number): Promise<boolean> {
        const { affected } = await this.dataSource
            .createQueryBuilder()
            .update(LockEntity)
            .set({ expiresAt: () => EXPIRES_IN })
            .where(HELD_BY, { key, owner, ttl })
            .execute();

        return affected === 1;
    }

    async release(key: string, owner: string): Promise<boolean> {
        const { affected } = await this.dataSource
            .createQueryBuilder()
            .update(LockEntity)
            .set({ owner: null })
            .where(HELD_BY, { key, owner })
            .execute();

        return affected === 1;
    }
}
