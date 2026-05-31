import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { AuditService } from '../shared/services/audit.service';

/**
 * Middleware de auditoria avançada.
 * Loga todas as requisições no console e persiste ações críticas de gravação (POST, PUT, DELETE, PATCH) no banco.
 */
export function audit(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const start = Date.now();

  // Log ao finalizar a resposta
  res.on('finish', () => {
    const duration = Date.now() - start;
    const authReq = req as any;
    
    const userId = authReq.user?.userId;
    const clinicId = authReq.clinicId;
    const userAgent = req.get('user-agent')?.substring(0, 100);
    const ipAddress = req.ip;

    logger.info('Request completed', {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: ipAddress,
      userId: userId || 'anonymous',
      clinicId: clinicId || 'none',
      userAgent,
    });

    // Auditoria persistida: Grava no banco apenas se for uma requisição de gravação de sucesso (< 400)
    const writeMethods = ['POST', 'PUT', 'DELETE', 'PATCH'];
    if (writeMethods.includes(req.method) && res.statusCode < 400) {
      try {
        const { entity, action } = parseAuditAction(req.method, req.originalUrl);
        
        // Evita auditar a própria tabela de logs de auditoria
        if (entity !== 'AuditLog') {
          // Extrai o ID da entidade se estiver presente no path (ex: /api/pets/eb24f2de...)
          const pathParts = req.originalUrl.split('?')[0].split('/');
          const possibleEntityId = pathParts.length > 3 ? pathParts[3] : undefined;

          AuditService.log({
            clinicId,
            userId,
            action,
            entity,
            entityId: possibleEntityId && possibleEntityId.length === 36 ? possibleEntityId : undefined,
            ipAddress,
            userAgent,
            newValue: req.method !== 'DELETE' ? req.body : undefined,
          });
        }
      } catch (err) {
        logger.error('[AuditMiddleware] Falha ao processar logs de auditoria automatizada:', err);
      }
    }
  });

  next();
}

/**
 * Auxiliar para inferir a entidade e a ação de auditoria com base na requisição HTTP
 */
function parseAuditAction(method: string, url: string): { entity: string; action: string } {
  const path = url.split('?')[0].toLowerCase();
  
  let entity = 'System';
  let actionPrefix = 'UNKNOWN';

  if (path.includes('/api/auth')) {
    entity = 'User';
    actionPrefix = 'AUTH';
  } else if (path.includes('/api/clinics')) {
    entity = 'Clinic';
    actionPrefix = 'CLINIC';
  } else if (path.includes('/api/tutors')) {
    entity = 'Tutor';
    actionPrefix = 'TUTOR';
  } else if (path.includes('/api/pets')) {
    entity = 'Pet';
    actionPrefix = 'PET';
  } else if (path.includes('/api/procedures')) {
    entity = 'Procedure';
    actionPrefix = 'PROCEDURE';
  } else if (path.includes('/api/reminders')) {
    entity = 'Reminder';
    actionPrefix = 'REMINDER';
  } else if (path.includes('/api/imports')) {
    entity = 'Import';
    actionPrefix = 'IMPORT';
  }

  let methodSuffix = 'ACTION';
  switch (method) {
    case 'POST':
      methodSuffix = path.includes('/login') ? 'LOGIN' : 'CREATE';
      break;
    case 'PUT':
    case 'PATCH':
      methodSuffix = 'UPDATE';
      break;
    case 'DELETE':
      methodSuffix = 'DELETE';
      break;
  }

  return {
    entity,
    action: `${actionPrefix}_${methodSuffix}`,
  };
}
