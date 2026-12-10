import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { createApplication, createOpenApiDocument } from '../app.setup.js';
import { contractPackageFile, openApiFile } from './openapi-file.js';

async function bootstrap() {
    const { app } = await createApplication({ shutdownHooks: false });

    try {
        const document = createOpenApiDocument(app);
        const file = openApiFile();
        const packaged = contractPackageFile();
        const json = `${JSON.stringify(document, null, 2)}\n`;

        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, json);
        mkdirSync(dirname(packaged), { recursive: true });
        copyFileSync(file, packaged);

        console.log(`Wrote ${file}`);
        console.log(`Wrote ${packaged}`);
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
