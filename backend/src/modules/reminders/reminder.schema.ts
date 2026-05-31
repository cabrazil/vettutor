import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination';
import { ReminderStatus, ReminderChannel } from '../../shared/types';

export const listRemindersQuerySchema = paginationSchema.extend({
  status: z.nativeEnum(ReminderStatus, {
    message: 'Status do lembrete inválido.',
  }).optional(),
  channel: z.nativeEnum(ReminderChannel, {
    message: 'Canal de lembrete inválido.',
  }).optional(),
  search: z.string().optional(), // Busca por nome do tutor ou do pet
});

export const updateReminderStatusSchema = z.object({
  status: z.nativeEnum(ReminderStatus, {
    message: 'Status de lembrete inválido para atualização manual.',
  }),
});

export type ListRemindersQueryInput = z.infer<typeof listRemindersQuerySchema>;
export type UpdateReminderStatusInput = z.infer<typeof updateReminderStatusSchema>;
