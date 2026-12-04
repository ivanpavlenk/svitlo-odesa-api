import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLocks1796384201133 implements MigrationInterface {
    name = 'AddLocks1796384201133'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SEQUENCE "locks_fencing_token_seq"`);
        await queryRunner.query(`CREATE TABLE "locks" ("key" text NOT NULL, "owner" text, "fencing_token" bigint NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_c6e1e10d298aec42ba087dd57e5" PRIMARY KEY ("key"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "locks"`);
        await queryRunner.query(`DROP SEQUENCE "locks_fencing_token_seq"`);
    }

}
