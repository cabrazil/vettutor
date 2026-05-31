import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { ProcedureService } from './procedure.service';
import { TenantError } from '../../shared/errors';

const service = new ProcedureService();

export class ProcedureController {
  // ============================================
  // Tipos de Procedimentos (ProcedureTypes)
  // ============================================

  public async createType(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const body = (req as any).bodyValidated || req.body;
      const type = await service.createType(clinicId, body);

      const response: ApiResponse = {
        success: true,
        message: 'Tipo de procedimento cadastrado com sucesso!',
        data: type,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async listTypes(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const types = await service.listTypes();

      const response: ApiResponse = {
        success: true,
        data: types,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // Registro de Procedimentos (Procedures)
  // ============================================

  public async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const body = (req as any).bodyValidated || req.body;
      const result = await service.create(clinicId, body);

      const response: ApiResponse = {
        success: true,
        message: 'Procedimento registrado com sucesso!',
        data: result,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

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
      const procedure = await service.getById(id);

      const response: ApiResponse = {
        success: true,
        data: procedure,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      await service.delete(id);

      const response: ApiResponse = {
        success: true,
        message: 'Procedimento excluído com sucesso!',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
