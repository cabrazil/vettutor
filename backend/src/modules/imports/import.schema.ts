import { z } from 'zod';
import { PetSex, Species } from '../../shared/types';

export const importCsvRowSchema = z.object({
  // Dados do Tutor
  tutorName: z.string().min(3, 'Nome do tutor deve ter pelo menos 3 caracteres.'),
  tutorEmail: z.string().email('E-mail do tutor é inválido.').optional().or(z.literal('')),
  tutorPhone: z.string().optional().or(z.literal('')),
  tutorCpf: z.string().optional().or(z.literal('')),
  tutorAddress: z.string().optional().or(z.literal('')),

  // Dados do Pet
  petName: z.string().min(1, 'Nome do pet é obrigatório.'),
  petSpecies: z.nativeEnum(Species, {
    message: 'Espécie inválida (DOG, CAT).',
  }),
  petBreed: z.string().optional().or(z.literal('')),
  petBirthDate: z.preprocess((val) => {
    if (typeof val === 'string' && val.trim() !== '') {
      const date = new Date(val);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    return undefined;
  }, z.date().optional()),
  petWeight: z.preprocess((val) => {
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = parseFloat(val.replace(',', '.'));
      if (!isNaN(parsed)) {
        return parsed;
      }
    }
    return undefined;
  }, z.number().positive('O peso do pet deve ser maior que zero.').optional()),
  petSex: z.nativeEnum(PetSex, {
    message: 'Sexo do pet inválido (MALE, FEMALE).',
  }),
});

export const importRequestSchema = z.object({
  csvContent: z.string().min(10, 'O conteúdo CSV está muito curto.'),
});

export type ImportCsvRowInput = z.infer<typeof importCsvRowSchema>;
export type ImportRequestInput = z.infer<typeof importRequestSchema>;
