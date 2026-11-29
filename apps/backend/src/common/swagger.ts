import type { OpenAPIObject } from '@nestjs/swagger';
import { z } from 'zod';

type Schemas = NonNullable<NonNullable<OpenAPIObject['components']>['schemas']>;

/** Documents a Zod schema so validation and Swagger cannot drift apart. */
export function toOpenApiSchema(schema: z.ZodType): Schemas[string] {
  return z.toJSONSchema(schema, { target: 'openapi-3.0', io: 'input' }) as Schemas[string];
}
