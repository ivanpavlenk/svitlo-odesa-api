import { join } from 'node:path';

export function openApiFile(): string {
    return join(process.cwd(), 'openapi', 'openapi.json');
}
