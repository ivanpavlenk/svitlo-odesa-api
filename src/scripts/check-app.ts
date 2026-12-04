import { createApplication } from '../app.setup.js';

async function expectJson(url: string): Promise<unknown> {
    const response = await fetch(url, { headers: { connection: 'close' } });
    const body = await response.text();

    if (!response.ok) {
        throw new Error(`${url} returned ${response.status}: ${body}`);
    }

    return JSON.parse(body) as unknown;
}

async function bootstrap() {
    const { app, config } = await createApplication({
        shutdownHooks: false,
    });

    await app.listen(0, '127.0.0.1');
    const root = `${await app.getUrl()}/${config.apiPrefix}/v1`;

    const live = await expectJson(`${root}/health/live`);
    const ready = await expectJson(`${root}/health/ready`);
    const schedules = await expectJson(`${root}/schedules`);

    if (
        !live ||
        typeof live !== 'object' ||
        (live as { status?: string }).status !== 'ok'
    ) {
        throw new Error('Liveness check did not return status ok');
    }

    if (
        !ready ||
        typeof ready !== 'object' ||
        (ready as { status?: string }).status !== 'ok'
    ) {
        throw new Error('Readiness check did not return status ok');
    }

    if (!Array.isArray(schedules)) {
        throw new Error('GET /schedules did not return an array');
    }

    console.log(
        `Application is up: live, ready, schedules (${schedules.length})`,
    );

    await new Promise((resolve) => setTimeout(resolve, 250));
    process.exit(0);
}

bootstrap().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
});
