import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { TutorService } from './tutor.service';
import { TenantError } from '../../shared/errors';

const tutorService = new TutorService();

export class TutorController {
  public async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const body = (req as any).bodyValidated || req.body;
      const tutor = await tutorService.create(clinicId, body);

      const response: ApiResponse = {
        success: true,
        message: 'Tutor cadastrado com sucesso!',
        data: tutor,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as any).queryValidated || req.query;
      const result = await tutorService.list(query);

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
      const tutor = await tutorService.getById(id);

      const response: ApiResponse = {
        success: true,
        data: tutor,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async update(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const body = (req as any).bodyValidated || req.body;
      const tutor = await tutorService.update(id, clinicId, body);

      const response: ApiResponse = {
        success: true,
        message: 'Tutor atualizado com sucesso!',
        data: tutor,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      await tutorService.delete(id);

      const response: ApiResponse = {
        success: true,
        message: 'Tutor excluído com sucesso!',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
