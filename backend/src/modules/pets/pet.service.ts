import { prisma } from '../../shared/prisma';
import { NotFoundError } from '../../shared/errors';
import { CreatePetInput, UpdatePetInput, ListPetsQueryInput } from './pet.schema';
import { buildPaginationArgs, buildPaginatedResponse } from '../../shared/pagination';

export class PetService {
  /**
   * Cadastra um novo Pet associado a um tutor na clínica autenticada
   */
  public async create(clinicId: string, data: CreatePetInput) {
    // 1. Verifica se o tutor existe na clínica (a extensão do Prisma injeta o clinicId automaticamente)
    const tutor = await prisma.tutor.findUnique({
      where: { id: data.tutorId },
    });

    if (!tutor) {
      throw new NotFoundError('Tutor', data.tutorId);
    }

    // 2. Cria o pet (o clinicId é injetado também na tipagem estática agora)
    const pet = await prisma.pet.create({
      data: {
        clinicId,
        tutorId: data.tutorId,
        name: data.name,
        species: data.species,
        breed: data.breed === '' ? null : data.breed,
        birthDate: data.birthDate,
        weight: data.weight,
        sex: data.sex,
      },
    });

    return pet;
  }

  /**
   * Lista pets cadastrados na clínica (com paginação e filtros)
   */
  public async list(params: ListPetsQueryInput) {
    const { search, species, ...paginationParams } = params;
    const paginationArgs = buildPaginationArgs(paginationParams);

    const where: any = {};
    
    // Filtro por espécie
    if (species) {
      where.species = species;
    }

    // Filtro por busca textual (nome do pet ou raça)
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { breed: { contains: search, mode: 'insensitive' } },
        // Permite buscar também pelo nome do tutor!
        {
          tutor: {
            name: { contains: search, mode: 'insensitive' },
          },
        },
      ];
    }

    // Busca dados e contagem concorrentes
    const [pets, total] = await Promise.all([
      prisma.pet.findMany({
        where,
        ...paginationArgs,
        include: {
          tutor: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.pet.count({ where }),
    ]);

    return buildPaginatedResponse(pets, total, paginationParams);
  }

  /**
   * Detalha um pet específico com seu tutor, procedimentos e lembretes futuros
   */
  public async getById(id: string) {
    const pet = await prisma.pet.findUnique({
      where: { id },
      include: {
        tutor: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
        procedures: {
          include: {
            procedureType: {
              select: {
                name: true,
                category: true,
              },
            },
          },
          orderBy: { performedAt: 'desc' },
        },
        reminders: {
          where: {
            status: 'PENDING',
          },
          orderBy: { scheduledFor: 'asc' },
        },
      },
    });

    if (!pet) {
      throw new NotFoundError('Pet', id);
    }

    return pet;
  }

  /**
   * Atualiza dados de um pet
   */
  public async update(id: string, data: UpdatePetInput) {
    const pet = await prisma.pet.findUnique({
      where: { id },
    });

    if (!pet) {
      throw new NotFoundError('Pet', id);
    }

    // Se o tutorId mudou, valida o tutor
    if (data.tutorId && data.tutorId !== pet.tutorId) {
      const tutor = await prisma.tutor.findUnique({
        where: { id: data.tutorId },
      });

      if (!tutor) {
        throw new NotFoundError('Tutor', data.tutorId);
      }
    }

    const updatedPet = await prisma.pet.update({
      where: { id },
      data: {
        tutorId: data.tutorId,
        name: data.name,
        species: data.species,
        breed: data.breed === '' ? null : data.breed,
        birthDate: data.birthDate,
        weight: data.weight,
        sex: data.sex,
      },
    });

    return updatedPet;
  }

  /**
   * Deleta logicamente (Soft Delete) um pet
   */
  public async delete(id: string) {
    const pet = await prisma.pet.findUnique({
      where: { id },
    });

    if (!pet) {
      throw new NotFoundError('Pet', id);
    }

    // Soft delete transparentemente ativado no interceptor Prisma
    await prisma.pet.delete({
      where: { id },
    });
  }
}
