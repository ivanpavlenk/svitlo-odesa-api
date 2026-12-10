import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const destination = 'released-openapi.json';
const version = process.env.PRODUCTION_CONTRACT_VERSION;

if (version) {
    console.log(`Production contract version: ${version}`);
    const packed = execFileSync(
        'npm',
        ['pack', `@ivanpavlenk/svitlo-api-contract@${version}`, '--json'],
        { encoding: 'utf8' },
    );
    const filename = JSON.parse(packed).at(-1).filename;
    execFileSync('tar', ['-xzf', filename, 'package/openapi.json'], {
        stdio: 'inherit',
    });
    writeFileSync(destination, readFileSync('package/openapi.json'));
} else {
    const base = process.env.GITHUB_BASE_REF || 'main';
    console.log(
        `Production contract version is not set. Comparing with openapi.json from ${base}.`,
    );

    try {
        const spec = execFileSync(
            'git',
            ['show', `origin/${base}:openapi/openapi.json`],
            { encoding: 'utf8' },
        );
        writeFileSync(destination, spec.endsWith('\n') ? spec : `${spec}\n`);
    } catch (error) {
        console.log(
            `Could not read origin/${base}:openapi/openapi.json. Using the spec in this checkout.`,
        );
        console.error(error instanceof Error ? error.message : error);
        writeFileSync(destination, readFileSync('openapi/openapi.json'));
    }
}
