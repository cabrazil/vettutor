import { z } from 'zod';

// Regex simples para validar slugs de URL limpos (ex: vettutor-sp)
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const signupSchema = z.object({
  // Dados da Clínica
  clinicName: z.string()
    .min(3, 'O nome da clínica deve ter pelo menos 3 caracteres'),
  
  clinicSlug: z.string()
    .min(3, 'O slug da clínica deve ter pelo menos 3 caracteres')
    .regex(slugRegex, 'O slug deve conter apenas letras minúsculas, números e hífens (ex: minha-clinica-1)'),
  
  clinicEmail: z.string().email('E-mail da clínica inválido').optional().or(z.literal('')),
  clinicPhone: z.string().optional(),
  clinicAddress: z.string().optional(),

  // Dados do Proprietário (Owner)
  ownerName: z.string()
    .min(3, 'O nome do proprietário deve ter pelo menos 3 caracteres'),
  
  ownerEmail: z.string()
    .email('E-mail do proprietário inválido'),
  
  ownerPassword: z.string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres'),
});

export const loginSchema = z.object({
  clinicSlug: z.string()
    .min(3, 'O slug deve ter pelo menos 3 caracteres'),
  
  email: z.string()
    .email('E-mail inválido'),
  
  password: z.string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
