import { z } from 'zod';

export const updateClinicSchema = z.object({
  name: z.string().min(3, 'O nome da clínica deve ter pelo menos 3 caracteres').optional(),
  email: z.string().email('E-mail inválido').optional().nullable().or(z.literal('')),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

export type UpdateClinicInput = z.infer<typeof updateClinicSchema>;
