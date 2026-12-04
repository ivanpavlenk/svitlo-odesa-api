import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchedules1795865790590 implements MigrationInterface {
    name = 'InitSchedules1795865790590'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "schedules" ("id" SERIAL NOT NULL, "initiator" character varying(100) NOT NULL, "queue" character varying(10) NOT NULL, "date" date NOT NULL, "hours" smallint array NOT NULL, "status" character varying(50) NOT NULL, "sourceUpdatedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_0b19d77a169fac9f05a469fb518" UNIQUE ("initiator", "queue", "date"), CONSTRAINT "PK_7e33fc2ea755a5765e3564e66dd" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "schedules"`);
    }

}
