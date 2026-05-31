import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { ImportService } from './import.service';
import { TenantError } from '../../shared/errors';

const service = new ImportService();

export class ImportController {
  /**
   * Endpoint para importar lote de Tutores e Pets via conteúdo textual CSV
   */
  public async importCsv(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const body = (req as any).bodyValidated || req.body;
      const result = await service.importCsv(clinicId, body.csvContent);

      const response: ApiResponse = {
        success: true,
        message: `Importação de dados concluída! Processadas ${result.totalLines} linhas de dados.`,
        data: result,
      };

      // Se houveram apenas erros, podemos avisar no status code, mas como é um processamento
      // com suporte a falha parcial, retornamos 200 OK com o sumário completo de sucessos/erros.
      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
