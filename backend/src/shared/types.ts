import { Request } from 'express';

/** Roles de usuário dentro de uma clínica */
export enum UserRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  VET = 'VET',
  STAFF = 'STAFF',
}

/** Dados do usuário autenticado (extraído do JWT) */
export interface AuthUser {
  userId: string;
  clinicId: string;
  role: UserRole;
  email: string;
}

/** Request com dados de autenticação e tenant */
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  clinicId?: string;
}

/** Resposta padrão da API */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    perPage?: number;
    total?: number;
    totalPages?: number;
  };
}

/** Parâmetros de paginação */
export interface PaginationParams {
  page: number;
  perPage: number;
  orderBy?: string;
  order?: 'asc' | 'desc';
}

/** Status de um ImportJob */
export enum ImportStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Status de um Reminder */
export enum ReminderStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/** Canal de envio de lembretes */
export enum ReminderChannel {
  PUSH = 'PUSH',
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
  SMS = 'SMS',
}

/** Categorias de procedimentos */
export enum ProcedureCategory {
  VACCINE = 'VACCINE',
  BATH = 'BATH',
  GROOMING = 'GROOMING',
  CHECKUP = 'CHECKUP',
  DEWORMING = 'DEWORMING',
  FLEA_TICK = 'FLEA_TICK',
  EXAM = 'EXAM',
  MEDICATION = 'MEDICATION',
  OTHER = 'OTHER',
}

/** Espécies suportadas */
export enum Species {
  DOG = 'DOG',
  CAT = 'CAT',
}

/** Sexo do pet */
export enum PetSex {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}
