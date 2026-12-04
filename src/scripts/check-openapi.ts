import { readFileSync } from 'node:fs';

import SwaggerParser from '@apidevtools/swagger-parser';

import { createApplication, createOpenApiDocument } from '../app.setup.js';
import { openApiFile } from './openapi-file.js';

async function bootstrap() {
    const file = openApiFile();
    const saved = JSON.parse(readFileSync(file, 'utf8')) as Record<
        string,
        unknown
    >;

    await SwaggerParser.validate(structuredClone(saved));

    const { app } = await createApplication({ shutdownHooks: false });
    const fresh = createOpenApiDocument(app);

    if (JSON.stringify(saved) !== JSON.stringify(fresh)) {
        throw new Error(
            `${file} does not match the application. Run npm run openapi:generate.`,
        );
    }

    console.log(
        `${file} is a valid OpenAPI document and matches the application`,
    );
    process.exit(0);
}

bootstrap().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
});
