import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../shared/types';
import { TenantError } from '../shared/errors';
import { runWithTenant } from '../shared/tenantStorage';
import logger from '../utils/logger';

/**
 * Middleware que extrai o clinicId do usuário autenticado,
 * o injeta no request e inicia o escopo AsyncLocalStorage
 * para isolamento multi-tenant automático nas queries do Prisma.
 * 
 * Deve ser usado APÓS o middleware de autenticação (auth).
 */
export function tenantContext(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const user = req.user;

  if (!user || !user.clinicId) {
    throw new TenantError('Clínica não identificada. Autenticação inválida.');
  }

  // Injeta clinicId no request para fácil acesso em controllers
  req.clinicId = user.clinicId;

  logger.debug(`Tenant context set: clinicId=${user.clinicId}, userId=${user.userId}`);

  // Executa todas as funções e controllers seguintes no escopo seguro deste tenant
  runWithTenant(
    { clinicId: user.clinicId, userId: user.userId },
    () => {
      // Chama o próximo middleware ou controller
      next();
      return Promise.resolve();
    }
  );
}
