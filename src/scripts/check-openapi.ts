import { readFileSync } from 'node:fs';

import SwaggerParser from '@apidevtools/swagger-parser';

import { createApplication, createOpenApiDocument } from '../app.setup.js';
import { contractPackageFile, openApiFile } from './openapi-file.js';

async function bootstrap() {
    const file = openApiFile();

    await SwaggerParser.validate(file);

    const saved = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    const packaged = JSON.parse(
        readFileSync(contractPackageFile(), 'utf8'),
    ) as unknown;

    if (JSON.stringify(saved) !== JSON.stringify(packaged)) {
        throw new Error(
            `${contractPackageFile()} does not match ${file}. Run npm run openapi:generate.`,
        );
    }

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
