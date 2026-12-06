'use strict';
/** OpenAPI 3.0 document for the exported 4GL functions (from rest_api.json). */
function schemaFor(type) { return { type: type === 'integer' ? 'integer' : type === 'number' ? 'number' : 'string' }; }

function buildOpenApi(api, { title = '4GL functions', version = '1.0.0', serverUrl, apiKey } = {}) {
    const paths = {};
    for (const [name, f] of Object.entries(api.functions)) {
        const props = Object.fromEntries(f.params.map(p => [p.name, schemaFor(p.type)]));
        const returnsObject = f.returns.length > 1;
        const resultSchema = f.returns.length === 0 ? { nullable: true }
            : returnsObject ? { type: 'object', properties: Object.fromEntries(f.returns.map(r => [r.name, { ...schemaFor(r.type), nullable: true }])) }
            : { ...schemaFor(f.returns[0].type), nullable: true };
        paths[`/api/${name}`] = {
            post: {
                operationId: name,
                summary: `Call 4GL function ${name}(${f.params.map(p => p.name).join(', ')})`,
                description: 'Body is either an object of named parameters (as the 4GL parameter names) or an array of positional arguments. ' +
                    'CHAR values come back with trailing blanks removed; a CHAR NULL is returned as an empty string. Numeric NULLs are null.',
                requestBody: f.params.length ? {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object', properties: props, required: f.params.map(p => p.name), additionalProperties: false } } },
                } : undefined,
                responses: {
                    200: { description: 'Function returned', content: { 'application/json': { schema: { type: 'object', properties: { result: resultSchema, status: { type: 'integer', description: '4GL STATUS after the call (0 = ok; negative = SQL/runtime error)' } } } } } },
                    400: { $ref: '#/components/responses/Error' }, 401: { $ref: '#/components/responses/Error' },
                    404: { $ref: '#/components/responses/Error' }, 502: { $ref: '#/components/responses/Error' },
                    503: { $ref: '#/components/responses/Error' }, 504: { $ref: '#/components/responses/Error' },
                },
            },
        };
    }
    return {
        openapi: '3.0.3',
        info: { title, version },
        servers: serverUrl ? [{ url: serverUrl }] : undefined,
        paths,
        components: {
            responses: { Error: { description: 'Error', content: { 'application/json': { schema: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } } } } } } } } },
            securitySchemes: apiKey ? { bearer: { type: 'http', scheme: 'bearer' } } : undefined,
        },
        security: apiKey ? [{ bearer: [] }] : undefined,
    };
}

module.exports = { buildOpenApi };
