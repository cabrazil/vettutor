import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination';

export const createTutorSchema = z.object({
  name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('E-mail inválido').optional().nullable().or(z.literal('')),
  phone: z.string().min(8, 'O telefone deve ter pelo menos 8 dígitos'),
  cpf: z.string().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable().or(z.literal('')),
});

export const updateTutorSchema = z.object({
  name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres').optional(),
  email: z.string().email('E-mail inválido').optional().nullable().or(z.literal('')),
  phone: z.string().min(8, 'O telefone deve ter pelo menos 8 dígitos').optional(),
  cpf: z.string().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable().or(z.literal('')),
});

export const listTutorsQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
});

export type CreateTutorInput = z.infer<typeof createTutorSchema>;
export type UpdateTutorInput = z.infer<typeof updateTutorSchema>;
export type ListTutorsQueryInput = z.infer<typeof listTutorsQuerySchema>;
