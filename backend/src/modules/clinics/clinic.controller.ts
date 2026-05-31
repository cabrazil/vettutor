import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../../shared/types';
import { ClinicService } from './clinic.service';
import { TenantError } from '../../shared/errors';

const clinicService = new ClinicService();

export class ClinicController {
  public async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const clinic = await clinicService.getProfile(clinicId);

      const response: ApiResponse = {
        success: true,
        data: clinic,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  public async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const clinicId = req.clinicId;
      if (!clinicId) {
        throw new TenantError();
      }

      const updatedClinic = await clinicService.updateProfile(clinicId, req.body);

      const response: ApiResponse = {
        success: true,
        message: 'Configurações da clínica atualizadas com sucesso!',
        data: updatedClinic,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
