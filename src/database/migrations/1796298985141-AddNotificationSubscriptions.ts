import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotificationSubscriptions1796298985141 implements MigrationInterface {
    name = 'AddNotificationSubscriptions1796298985141'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "user_devices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "pushToken" character varying NOT NULL, "platform" character varying(20) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_cf7f109c68eaf3be4884a00e003" UNIQUE ("pushToken"), CONSTRAINT "PK_c9e7e648903a9e537347aba4371" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e12ac4f8016243ac71fd2e415a" ON "user_devices"  ("userId") `);
        await queryRunner.query(`CREATE TABLE "notification_subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "queue" character varying(10) NOT NULL, "notifyBefore" smallint array NOT NULL DEFAULT '{}', "notifyOnChange" boolean NOT NULL DEFAULT true, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_10d30f9506ec1132570b9280079" UNIQUE ("userId"), CONSTRAINT "PK_8cfec5d2a549ff20d1f4e648226" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ab78f1dfa6705acdba24a243aa" ON "notification_subscriptions"  ("queue") `);
        await queryRunner.query(`ALTER TABLE "user_devices" ADD CONSTRAINT "FK_e12ac4f8016243ac71fd2e415af" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notification_subscriptions" ADD CONSTRAINT "FK_10d30f9506ec1132570b9280079" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "notification_subscriptions" DROP CONSTRAINT "FK_10d30f9506ec1132570b9280079"`);
        await queryRunner.query(`ALTER TABLE "user_devices" DROP CONSTRAINT "FK_e12ac4f8016243ac71fd2e415af"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ab78f1dfa6705acdba24a243aa"`);
        await queryRunner.query(`DROP TABLE "notification_subscriptions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e12ac4f8016243ac71fd2e415a"`);
        await queryRunner.query(`DROP TABLE "user_devices"`);
    }

}
