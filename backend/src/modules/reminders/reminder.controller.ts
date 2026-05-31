import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { ReminderService } from './reminder.service';
import { TenantError } from '../../shared/errors';

const service = new ReminderService();

export class ReminderController {
  public async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as any).queryValidated || req.query;
      const result = await service.list(query);

      const response: ApiResponse = {
        success: true,
        data: result.data,
        meta: result.meta,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const reminder = await service.getById(id);

      const response: ApiResponse = {
        success: true,
        data: reminder,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const body = (req as any).bodyValidated || req.body;
      const reminder = await service.updateStatus(id, body);

      const response: ApiResponse = {
        success: true,
        message: 'Status do lembrete atualizado com sucesso!',
        data: reminder,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Endpoint administrativo que força a execução manual e imediata dos workers de envio de lembretes
   */
  public async triggerWorker(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      // 1. Apenas administradores/donos da clínica podem disparar o processamento forçado
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const sentCount = await service.processPendingReminders();
      const expiredCount = await service.processExpiredReminders();

      const response: ApiResponse = {
        success: true,
        message: 'Processamento forçado dos workers executado com sucesso!',
        data: {
          remindersSent: sentCount,
          remindersExpired: expiredCount,
          processedAt: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
