import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination';
import { ProcedureCategory } from '../../shared/types';

export const createProcedureTypeSchema = z.object({
  name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  category: z.nativeEnum(ProcedureCategory, {
    message: 'Categoria de procedimento inválida.',
  }).default(ProcedureCategory.OTHER),
  defaultIntervalDays: z.coerce.number().int().positive('O intervalo em dias deve ser positivo').optional().nullable(),
});

export const createProcedureSchema = z.object({
  petId: z.string().uuid('ID do pet inválido'),
  procedureTypeId: z.string().uuid('ID do tipo de procedimento inválido'),
  performedAt: z.string().datetime({ precision: 3 }).optional().nullable().or(z.literal(''))
    .or(z.string().date().optional().nullable())
    .transform((val) => (val ? new Date(val) : new Date())),
  notes: z.string().optional().nullable().or(z.literal('')),
});

export const listProceduresQuerySchema = paginationSchema.extend({
  petId: z.string().uuid('ID do pet inválido').optional(),
  category: z.nativeEnum(ProcedureCategory).optional(),
});

export type CreateProcedureTypeInput = z.infer<typeof createProcedureTypeSchema>;
export type CreateProcedureInput = z.infer<typeof createProcedureSchema>;
export type ListProceduresQueryInput = z.infer<typeof listProceduresQuerySchema>;
