import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticatedRequest, AuthUser } from '../shared/types';
import { UnauthorizedError, ForbiddenError } from '../shared/errors';

/**
 * Middleware de autenticação via JWT.
 * Extrai o token do header Authorization (Bearer token).
 */
export function auth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Token não fornecido');
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    req.user = decoded;
    next();
  } catch (error) {
    throw new UnauthorizedError('Token inválido ou expirado');
  }
}

/**
 * Middleware de autorização por roles.
 * Deve ser usado APÓS o middleware auth.
 * 
 * Uso:
 *   router.delete('/pets/:id', auth, authorize('OWNER', 'ADMIN'), controller.delete);
 */
export function authorize(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError(
        `Acesso negado. Roles permitidas: ${allowedRoles.join(', ')}`,
      );
    }

    next();
  };
}
