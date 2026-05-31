import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { DashboardService } from './dashboard.service';
import { TenantError } from '../../shared/errors';

const service = new DashboardService();

export class DashboardController {
  /**
   * Obtém estatísticas analíticas e de engajamento da clínica veterinária autenticada
   */
  public async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const stats = await service.getStats();

      const response: ApiResponse = {
        success: true,
        message: 'Métricas analíticas do dashboard carregadas com sucesso!',
        data: stats,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
