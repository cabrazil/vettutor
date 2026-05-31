import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../shared/errors';

type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Middleware factory que valida request usando schemas Zod.
 * 
 * Uso:
 *   router.post('/pets', validate({ body: createPetSchema }), controller.create);
 *   router.get('/pets', validate({ query: listPetsSchema }), controller.list);
 */
export function validate(schemas: Partial<Record<ValidationTarget, ZodSchema>>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: Record<string, string[]> = {};

    for (const [target, schema] of Object.entries(schemas) as [ValidationTarget, ZodSchema][]) {
      try {
        const validated = schema.parse(req[target]);
        // Salva na propriedade alternativa dedicada
        (req as any)[`${target}Validated`] = validated;
        
        // Também tenta sobrescrever com dados validados mantendo a referência original
        const targetObj = req[target];
        if (targetObj && typeof targetObj === 'object') {
          for (const key of Object.keys(targetObj)) {
            delete (targetObj as any)[key];
          }
          Object.assign(targetObj, validated);
        } else {
          (req as any)[target] = validated;
        }
      } catch (error) {
        if (error instanceof ZodError) {
          for (const issue of error.issues) {
            const path = `${target}.${issue.path.join('.')}`;
            if (!errors[path]) {
              errors[path] = [];
            }
            errors[path].push(issue.message);
          }
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    next();
  };
}
