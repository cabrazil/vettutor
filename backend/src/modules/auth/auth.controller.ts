import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { ApiResponse } from '../../shared/types';

const authService = new AuthService();

export class AuthController {
  public async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.signup(req.body);
      
      const response: ApiResponse = {
        success: true,
        message: 'Clínica e administrador cadastrados com sucesso!',
        data: result,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login(req.body);

      const response: ApiResponse = {
        success: true,
        message: 'Autenticado com sucesso!',
        data: result,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
