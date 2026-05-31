import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination';
import { Species, PetSex } from '../../shared/types';

export const createPetSchema = z.object({
  tutorId: z.string().uuid('ID do tutor inválido'),
  name: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  species: z.nativeEnum(Species, {
    message: 'Espécie inválida. Escolha DOG ou CAT.',
  }),
  breed: z.string().optional().nullable().or(z.literal('')),
  birthDate: z.string().datetime({ precision: 3 }).optional().nullable().or(z.literal(''))
    .or(z.string().date().optional().nullable())
    .transform((val) => (val ? new Date(val) : null)),
  weight: z.coerce.number().positive('O peso deve ser positivo').optional().nullable(),
  sex: z.nativeEnum(PetSex, {
    message: 'Sexo inválido. Escolha MALE ou FEMALE.',
  }),
});

export const updatePetSchema = z.object({
  tutorId: z.string().uuid('ID do tutor inválido').optional(),
  name: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres').optional(),
  species: z.nativeEnum(Species, {
    message: 'Espécie inválida. Escolha DOG ou CAT.',
  }).optional(),
  breed: z.string().optional().nullable().or(z.literal('')),
  birthDate: z.string().date().optional().nullable().or(z.literal(''))
    .transform((val) => (val ? new Date(val) : null)),
  weight: z.coerce.number().positive('O peso deve ser positivo').optional().nullable(),
  sex: z.nativeEnum(PetSex, {
    message: 'Sexo inválido. Escolha MALE ou FEMALE.',
  }).optional(),
});

export const listPetsQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  species: z.nativeEnum(Species).optional(),
});

export type CreatePetInput = z.infer<typeof createPetSchema>;
export type UpdatePetInput = z.infer<typeof updatePetSchema>;
export type ListPetsQueryInput = z.infer<typeof listPetsQuerySchema>;
