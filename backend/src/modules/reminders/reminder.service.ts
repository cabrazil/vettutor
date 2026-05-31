import { prisma } from '../../shared/prisma';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { ListRemindersQueryInput, UpdateReminderStatusInput } from './reminder.schema';
import { buildPaginationArgs, buildPaginatedResponse } from '../../shared/pagination';
import { ReminderStatus, ReminderChannel } from '../../shared/types';
import logger from '../../utils/logger';

export class ReminderService {
  /**
   * Lista lembretes cadastrados na clínica autenticada (com paginação e filtros)
   */
  public async list(params: ListRemindersQueryInput) {
    const { status, channel, search, ...paginationParams } = params;
    const paginationArgs = buildPaginationArgs(paginationParams);

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (channel) {
      where.channel = channel;
    }

    // Busca textual no nome do pet ou do tutor
    if (search) {
      where.OR = [
        {
          pet: {
            name: { contains: search, mode: 'insensitive' },
          },
        },
        {
          tutor: {
            name: { contains: search, mode: 'insensitive' },
          },
        },
      ];
    }

    const [reminders, total] = await Promise.all([
      prisma.reminder.findMany({
        where,
        ...paginationArgs,
        include: {
          pet: {
            select: {
              id: true,
              name: true,
              species: true,
            },
          },
          tutor: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
            },
          },
          procedure: {
            include: {
              procedureType: {
                select: {
                  name: true,
                  category: true,
                },
              },
            },
          },
        },
        orderBy: { scheduledFor: 'asc' },
      }),
      prisma.reminder.count({ where }),
    ]);

    return buildPaginatedResponse(reminders, total, paginationParams);
  }

  /**
   * Detalha um lembrete específico
   */
  public async getById(id: string) {
    const reminder = await prisma.reminder.findUnique({
      where: { id },
      include: {
        pet: true,
        tutor: true,
        procedure: {
          include: {
            procedureType: true,
          },
        },
      },
    });

    if (!reminder) {
      throw new NotFoundError('Lembrete', id);
    }

    return reminder;
  }

  /**
   * Atualiza manualmente o status de um lembrete (Acknowledge, Cancel, etc.)
   */
  public async updateStatus(id: string, data: UpdateReminderStatusInput) {
    const reminder = await prisma.reminder.findUnique({
      where: { id },
    });

    if (!reminder) {
      throw new NotFoundError('Lembrete', id);
    }

    // Valida transições de status lógicas
    if (reminder.status === ReminderStatus.CANCELLED && data.status !== ReminderStatus.CANCELLED) {
      throw new ValidationError({ status: ['Lembretes já cancelados não podem ter o status alterado.'] });
    }

    const updated = await prisma.reminder.update({
      where: { id },
      data: {
        status: data.status,
        // Se confirmou o retorno, podemos registrar a data atual
        sentAt: data.status === ReminderStatus.ACKNOWLEDGED && !reminder.sentAt ? new Date() : reminder.sentAt,
      },
    });

    logger.info(`Lembrete ${id} atualizado manualmente para o status ${data.status}`);
    return updated;
  }

  /**
   * SISTEMA DE NOTIFICAÇÃO BACKGROUND (Global)
   * Busca e processa lembretes pendentes que venceram (scheduledFor <= agora)
   */
  public async processPendingReminders(): Promise<number> {
    const now = new Date();

    // Busca lembretes pendentes agendados para agora ou no passado
    // Como roda globalmente em background (fora de request), não há clinicId no AsyncLocalStorage.
    // O Prisma findMany retornará lembretes de todas as clínicas!
    const pendingReminders = await prisma.reminder.findMany({
      where: {
        status: ReminderStatus.PENDING,
        scheduledFor: {
          lte: now,
        },
      },
      include: {
        pet: true,
        tutor: true,
        procedure: {
          include: {
            procedureType: true,
          },
        },
      },
    });

    if (pendingReminders.length === 0) {
      return 0;
    }

    logger.info(`[Scheduler] Iniciando envio de ${pendingReminders.length} lembretes pendentes...`);

    let processedCount = 0;

    for (const reminder of pendingReminders) {
      try {
        const { tutor, pet, procedure, channel } = reminder;

        if (!tutor || !pet || !procedure) {
          logger.warn(`Lembrete ${reminder.id} possui dados incompletos. Ignorando.`);
          continue;
        }

        const procedureName = procedure.procedureType?.name || 'Procedimento Recorrente';

        // 1. Simulação Premium de Envio no Canal
        if (channel === ReminderChannel.WHATSAPP) {
          const message = `Olá, ${tutor.name}! 🐾 Aqui é da clínica veterinária. Passando para lembrar que está na hora de agendar o retorno do(a) ${pet.name} para realizar o procedimento: ${procedureName}. Vamos agendar?`;
          logger.info(`[NOTIFICAÇÃO ENVIADA - WHATSAPP] para ${tutor.name} (${tutor.phone}): "${message}"`);
        } else if (channel === ReminderChannel.EMAIL) {
          const message = `Prezado(a) ${tutor.name},\n\nEste é um lembrete preventivo de saúde para o seu pet ${pet.name}. Está no momento de agendar um retorno para o procedimento: ${procedureName}.\n\nEntre em contato conosco para agendar.\n\nAtenciosamente,\nSua Clínica Veterinária`;
          logger.info(`[NOTIFICAÇÃO ENVIADA - EMAIL] para ${tutor.name} (${tutor.email}): "${message.substring(0, 100)}..."`);
        } else {
          logger.info(`[NOTIFICAÇÃO ENVIADA - ${channel}] para ${tutor.name}`);
        }

        // 2. Atualiza o status para SENT e preenche sentAt
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: {
            status: ReminderStatus.SENT,
            sentAt: new Date(),
          },
        });

        processedCount++;
      } catch (error) {
        logger.error(`Erro ao processar lembrete individual ${reminder.id}:`, { error });
      }
    }

    logger.info(`[Scheduler] Envio de lembretes concluído. ${processedCount} lembretes processados e atualizados para SENT.`);
    return processedCount;
  }

  /**
   * SISTEMA DE EXPIRAÇÃO BACKGROUND (Global)
   * Lembretes enviados (SENT) há mais de 30 dias que não foram respondidos (ACKNOWLEDGED) são marcados como EXPIRED
   */
  public async processExpiredReminders(): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Busca lembretes SENT com mais de 30 dias desde o envio
    const expiredReminders = await prisma.reminder.findMany({
      where: {
        status: ReminderStatus.SENT,
        sentAt: {
          lte: thirtyDaysAgo,
        },
      },
    });

    if (expiredReminders.length === 0) {
      return 0;
    }

    logger.info(`[Scheduler] Expirando ${expiredReminders.length} lembretes antigos sem interação...`);

    const result = await prisma.reminder.updateMany({
      where: {
        id: {
          in: expiredReminders.map((r) => r.id),
        },
      },
      data: {
        status: ReminderStatus.EXPIRED,
      },
    });

    logger.info(`[Scheduler] Expiração concluída. ${result.count} lembretes atualizados para EXPIRED.`);
    return result.count;
  }
}
