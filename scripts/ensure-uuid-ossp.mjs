import pg from 'pg';

const client = new pg.Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
});

await client.connect();
await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
await client.end();
