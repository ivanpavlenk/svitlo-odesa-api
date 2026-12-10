import { join } from 'node:path';

export function openApiFile(): string {
    return join(process.cwd(), 'openapi', 'openapi.json');
}

export function contractPackageFile(): string {
    return join(process.cwd(), 'packages/svitlo-api-contract/openapi.json');
}
