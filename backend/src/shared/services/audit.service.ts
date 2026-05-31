import { prisma } from '../prisma';
import logger from '../../utils/logger';

export interface AuditLogInput {
  clinicId?: string;
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  oldValue?: any;
  newValue?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditService {
  /**
   * Grava um log de auditoria no banco de dados de forma assíncrona (non-blocking)
   */
  public static log(data: AuditLogInput): void {
    // Executamos no background para não prender a resposta HTTP do usuário
    prisma.auditLog.create({
      data: {
        clinicId: data.clinicId || null,
        userId: data.userId || null,
        action: data.action,
        entity: data.entity,
        entityId: data.entityId || null,
        oldValue: data.oldValue ? JSON.parse(JSON.stringify(data.oldValue)) : null,
        newValue: data.newValue ? JSON.parse(JSON.stringify(data.newValue)) : null,
        ipAddress: data.ipAddress || null,
        userAgent: data.userAgent || null,
      },
    })
    .then((created) => {
      logger.info(`[AuditService] Log de Auditoria gravado: ${created.action} na entidade ${created.entity} (${created.id})`);
    })
    .catch((err) => {
      logger.error(`[AuditService] Falha ao persistir log de auditoria no banco:`, err);
    });
  }
}
