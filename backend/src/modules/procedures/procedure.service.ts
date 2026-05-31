import { prisma } from '../../shared/prisma';
import { NotFoundError, ConflictError } from '../../shared/errors';
import { CreateProcedureInput, CreateProcedureTypeInput, ListProceduresQueryInput } from './procedure.schema';
import { buildPaginationArgs, buildPaginatedResponse } from '../../shared/pagination';
import { calculateNextDueDate } from '../../utils/date';
import { ReminderStatus, ReminderChannel } from '../../shared/types';
import logger from '../../utils/logger';

export class ProcedureService {
  /**
   * Cria um novo tipo de procedimento na clínica autenticada
   */
  public async createType(clinicId: string, data: CreateProcedureTypeInput) {
    const nameTrimmed = data.name.trim();

    // 1. Verifica duplicidade por nome na clínica
    const existing = await prisma.procedureType.findUnique({
      where: {
        clinicId_name: {
          clinicId,
          name: nameTrimmed,
        },
      },
    });

    if (existing) {
      throw new ConflictError('Já existe um tipo de procedimento com este nome nesta clínica.');
    }

    // 2. Cria o tipo de procedimento
    const type = await prisma.procedureType.create({
      data: {
        clinicId,
        name: nameTrimmed,
        category: data.category,
        defaultIntervalDays: data.defaultIntervalDays || null,
      },
    });

    return type;
  }

  /**
   * Lista todos os tipos de procedimentos da clínica
   */
  public async listTypes() {
    return prisma.procedureType.findMany({
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Registra um procedimento realizado em um pet e agenda lembrete de retorno automaticamente
   */
  public async create(clinicId: string, data: CreateProcedureInput) {
    // 1. Valida o pet (a extensão Prisma injeta o clinicId automaticamente)
    const pet = await prisma.pet.findUnique({
      where: { id: data.petId },
      include: { tutor: true },
    });

    if (!pet) {
      throw new NotFoundError('Pet', data.petId);
    }

    // 2. Valida o tipo de procedimento
    const procedureType = await prisma.procedureType.findUnique({
      where: { id: data.procedureTypeId },
    });

    if (!procedureType) {
      throw new NotFoundError('Tipo de Procedimento', data.procedureTypeId);
    }

    // 3. Calcula data de vencimento do próximo (se houver recorrência configurada)
    let nextDueDate: Date | null = null;
    if (procedureType.defaultIntervalDays) {
      nextDueDate = calculateNextDueDate(data.performedAt, procedureType.defaultIntervalDays);
    }

    // 4. Executa criação dentro de transação para garantir integridade do Lembrete automático
    const result = await prisma.$transaction(async (tx) => {
      // Cria o procedimento realizado
      const procedure = await tx.procedure.create({
        data: {
          clinicId,
          petId: data.petId,
          procedureTypeId: data.procedureTypeId,
          performedAt: data.performedAt,
          nextDueDate,
          notes: data.notes === '' ? null : data.notes,
        },
      });

      // Se houver vencimento futuro, agenda automaticamente o lembrete de retorno!
      let reminder = null;
      if (nextDueDate) {
        reminder = await tx.reminder.create({
          data: {
            clinicId, // Injetado manualmente para satisfazer chave no $transaction
            procedureId: procedure.id,
            petId: pet.id,
            tutorId: pet.tutorId,
            scheduledFor: nextDueDate,
            channel: ReminderChannel.WHATSAPP, // Canal padrão de alta conversão
            status: ReminderStatus.PENDING,
          },
        });

        logger.info(`Lembrete automático agendado para o tutor de ${pet.name} em ${nextDueDate.toLocaleDateString()}`);
      }

      return { procedure, reminder };
    });

    return result;
  }

  /**
   * Lista procedimentos realizados (com paginação e filtros)
   */
  public async list(params: ListProceduresQueryInput) {
    const { petId, category, ...paginationParams } = params;
    const paginationArgs = buildPaginationArgs(paginationParams);

    const where: any = {};

    if (petId) {
      where.petId = petId;
    }

    if (category) {
      where.procedureType = {
        category,
      };
    }

    const [procedures, total] = await Promise.all([
      prisma.procedure.findMany({
        where,
        ...paginationArgs,
        include: {
          pet: {
            select: {
              id: true,
              name: true,
            },
          },
          procedureType: {
            select: {
              id: true,
              name: true,
              category: true,
            },
          },
        },
        orderBy: { performedAt: 'desc' },
      }),
      prisma.procedure.count({ where }),
    ]);

    return buildPaginatedResponse(procedures, total, paginationParams);
  }

  /**
   * Detalha um procedimento específico com seus relacionamentos
   */
  public async getById(id: string) {
    const procedure = await prisma.procedure.findUnique({
      where: { id },
      include: {
        pet: {
          include: {
            tutor: true,
          },
        },
        procedureType: true,
        reminders: true,
      },
    });

    if (!procedure) {
      throw new NotFoundError('Procedimento', id);
    }

    return procedure;
  }

  /**
   * Exclui logicamente (Soft Delete) um procedimento realizado
   */
  public async delete(id: string) {
    const procedure = await prisma.procedure.findUnique({
      where: { id },
    });

    if (!procedure) {
      throw new NotFoundError('Procedimento', id);
    }

    // Soft delete transparentemente ativado no interceptor Prisma
    await prisma.procedure.delete({
      where: { id },
    });
  }
}
