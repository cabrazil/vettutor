import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { PetService } from './pet.service';
import { TenantError } from '../../shared/errors';

const petService = new PetService();

export class PetController {
  public async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const body = (req as any).bodyValidated || req.body;
      const pet = await petService.create(clinicId, body);

      const response: ApiResponse = {
        success: true,
        message: 'Pet cadastrado com sucesso!',
        data: pet,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as any).queryValidated || req.query;
      const result = await petService.list(query);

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
      const pet = await petService.getById(id);

      const response: ApiResponse = {
        success: true,
        data: pet,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const body = (req as any).bodyValidated || req.body;
      const pet = await petService.update(id, body);

      const response: ApiResponse = {
        success: true,
        message: 'Pet atualizado com sucesso!',
        data: pet,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      await petService.delete(id);

      const response: ApiResponse = {
        success: true,
        message: 'Pet excluído com sucesso!',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
