import { SwaggerModule } from '@nestjs/swagger';

import { createApplication, createOpenApiDocument } from './app.setup.js';

async function bootstrap() {
    const { app, config } = await createApplication();

    if (config.swaggerEnabled) {
        SwaggerModule.setup('docs', app, createOpenApiDocument(app));
    }

    await app.listen(config.port, '0.0.0.0');
}

bootstrap().catch((error: unknown) => {
    console.error('Application bootstrap failed', error);
    process.exit(1);
});
