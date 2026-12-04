import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { createApplication, createOpenApiDocument } from '../app.setup.js';
import { openApiFile } from './openapi-file.js';

async function bootstrap() {
    const { app } = await createApplication({ shutdownHooks: false });

    try {
        const document = createOpenApiDocument(app);
        const file = openApiFile();

        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, `${JSON.stringify(document, null, 2)}\n`);

        console.log(`Wrote ${file}`);
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

bootstrap().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
});
