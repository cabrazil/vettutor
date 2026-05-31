import { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError } from '../shared/errors';
import { ApiResponse } from '../shared/types';
import logger from '../utils/logger';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  logger.error(err.message, { stack: err.stack });

  // Erros de validação Zod
  if (err instanceof ValidationError) {
    const response: ApiResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.errors,
      },
    };
    res.status(err.statusCode).json(response);
    return;
  }

  // Erros operacionais conhecidos
  if (err instanceof AppError) {
    const response: ApiResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    };
    res.status(err.statusCode).json(response);
    return;
  }

  // Erros do Prisma
  if (err.constructor.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as any;
    let message = 'Erro de banco de dados';
    let statusCode = 400;

    switch (prismaError.code) {
      case 'P2002':
        message = `Registro duplicado: ${prismaError.meta?.target?.join(', ')}`;
        statusCode = 409;
        break;
      case 'P2025':
        message = 'Registro não encontrado';
        statusCode = 404;
        break;
      case 'P2003':
        message = 'Erro de referência: registro relacionado não encontrado';
        statusCode = 400;
        break;
    }

    const response: ApiResponse = {
      success: false,
      error: {
        code: `PRISMA_${prismaError.code}`,
        message,
      },
    };
    res.status(statusCode).json(response);
    return;
  }

  // Erros não tratados
  const response: ApiResponse = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'Erro interno do servidor'
        : err.message,
    },
  };
  res.status(500).json(response);
}
