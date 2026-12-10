import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import type { OpenAPIObject } from '@nestjs/swagger';

type JsonRecord = Record<string, unknown>;

export function assertOpenApiResponse(input: {
    document: OpenAPIObject;
    path: string;
    method: 'get' | 'post' | 'put' | 'delete';
    status: number;
    contentType: string;
    body: unknown;
}): void {
    const operation = operationFor(input.document, input.path, input.method);
    const responses = operation.responses;

    if (!isRecord(responses)) {
        throw new Error(`${label(input)} has no responses`);
    }

    const response = responses[String(input.status)];

    if (!isRecord(response)) {
        throw new Error(`${label(input)} has no documented response`);
    }

    const content = response.content;

    if (!isRecord(content)) {
        throw new Error(`${label(input)} has no response body`);
    }

    const media = content[input.contentType];

    if (!isRecord(media)) {
        throw new Error(`${label(input)} has no ${input.contentType} schema`);
    }

    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(toAjvSchema(resolveRefs(media.schema, input.document)));

    if (!validate(input.body)) {
        throw new Error(
            `${label(input)} does not match the OpenAPI schema: ${ajv.errorsText(validate.errors)}`,
        );
    }
}

function operationFor(
    document: OpenAPIObject,
    path: string,
    method: string,
): JsonRecord {
    const pathItem = document.paths?.[path];

    if (!isRecord(pathItem) || !isRecord(pathItem[method])) {
        throw new Error(`${method.toUpperCase()} ${path} is missing from the OpenAPI document`);
    }

    return pathItem[method];
}

function resolveRefs(
    schema: unknown,
    document: OpenAPIObject,
    seen: Set<string> = new Set(),
): unknown {
    if (Array.isArray(schema)) {
        return schema.map((item) => resolveRefs(item, document, seen));
    }

    if (!isRecord(schema)) {
        return schema;
    }

    if (typeof schema.$ref === 'string') {
        if (seen.has(schema.$ref)) {
            return {};
        }

        const next = new Set(seen);
        next.add(schema.$ref);
        const name = schema.$ref.replace('#/components/schemas/', '');
        return resolveRefs(document.components?.schemas?.[name], document, next);
    }

    return Object.fromEntries(
        Object.entries(schema).map(([key, value]) => [
            key,
            resolveRefs(value, document, seen),
        ]),
    );
}

function toAjvSchema(schema: unknown): unknown {
    if (Array.isArray(schema)) {
        return schema.map(toAjvSchema);
    }

    if (!isRecord(schema)) {
        return schema;
    }

    const converted = Object.fromEntries(
        Object.entries(schema)
            .filter(([key]) => key !== 'nullable')
            .map(([key, value]) => [key, toAjvSchema(value)]),
    );

    if (schema.nullable === true && typeof converted.type === 'string') {
        converted.type = [converted.type, 'null'];
    }

    return converted;
}

function label(input: { method: string; path: string; status: number }): string {
    return `${input.method.toUpperCase()} ${input.path} ${input.status}`;
}

function isRecord(value: unknown): value is JsonRecord {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
