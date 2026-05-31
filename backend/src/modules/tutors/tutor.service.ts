import { prisma } from '../../shared/prisma';
import { ConflictError, NotFoundError } from '../../shared/errors';
import { CreateTutorInput, UpdateTutorInput, ListTutorsQueryInput } from './tutor.schema';
import { buildPaginationArgs, buildPaginatedResponse } from '../../shared/pagination';

export class TutorService {
  /**
   * Cria um novo tutor na clínica autenticada
   */
  public async create(clinicId: string, data: CreateTutorInput) {
    // 1. Verifica se já existe tutor com este telefone na mesma clínica
    const existing = await prisma.tutor.findUnique({
      where: {
        clinicId_phone: {
          clinicId,
          phone: data.phone,
        },
      },
    });

    if (existing) {
      throw new ConflictError('Já existe um tutor cadastrado com este telefone nesta clínica.');
    }

    // 2. Persiste o tutor
    const tutor = await prisma.tutor.create({
      data: {
        clinicId,
        name: data.name,
        email: data.email === '' ? null : data.email,
        phone: data.phone,
        cpf: data.cpf === '' ? null : data.cpf,
        address: data.address === '' ? null : data.address,
      },
    });

    return tutor;
  }

  /**
   * Lista e busca tutores cadastrados na clínica (com paginação)
   */
  public async list(params: ListTutorsQueryInput) {
    const { search, ...paginationParams } = params;
    const paginationArgs = buildPaginationArgs(paginationParams as any);

    // Filtros de busca (nome, telefone ou CPF)
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { cpf: { contains: search } },
      ];
    }

    // Busca dados e contagem concorrentes
    const [tutors, total] = await Promise.all([
      prisma.tutor.findMany({
        where,
        ...paginationArgs,
        include: {
          pets: {
            orderBy: { name: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.tutor.count({ where }),
    ]);

    return buildPaginatedResponse(tutors, total, paginationParams);
  }

  /**
   * Detalha um tutor específico (com seus pets associados)
   */
  public async getById(id: string) {
    const tutor = await prisma.tutor.findUnique({
      where: { id },
      include: {
        pets: {
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!tutor) {
      throw new NotFoundError('Tutor', id);
    }

    return tutor;
  }

  /**
   * Atualiza dados de um tutor
   */
  public async update(id: string, clinicId: string, data: UpdateTutorInput) {
    const tutor = await prisma.tutor.findUnique({
      where: { id },
    });

    if (!tutor) {
      throw new NotFoundError('Tutor', id);
    }

    // Se o telefone foi atualizado, verifica conflito
    if (data.phone && data.phone !== tutor.phone) {
      const existing = await prisma.tutor.findUnique({
        where: {
          clinicId_phone: {
            clinicId,
            phone: data.phone,
          },
        },
      });

      if (existing) {
        throw new ConflictError('Já existe um tutor cadastrado com este telefone.');
      }
    }

    const updatedTutor = await prisma.tutor.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email === '' ? null : data.email,
        phone: data.phone,
        cpf: data.cpf === '' ? null : data.cpf,
        address: data.address === '' ? null : data.address,
      },
    });

    return updatedTutor;
  }

  /**
   * Deleta logicamente (Soft Delete) um tutor
   */
  public async delete(id: string) {
    const tutor = await prisma.tutor.findUnique({
      where: { id },
    });

    if (!tutor) {
      throw new NotFoundError('Tutor', id);
    }

    // A extensão Prisma Client intercepta o delete() e transforma em update(deletedAt)
    await prisma.tutor.delete({
      where: { id },
    });
  }
}
