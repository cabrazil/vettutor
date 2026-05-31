import { prisma } from '../../shared/prisma';
import { ReminderStatus, ProcedureCategory } from '../../shared/types';
import logger from '../../utils/logger';

// Tabela simulada de ticket médio de faturamento preventivo por categoria de procedimento
const TICKET_MEDIO_SIMULADO: Record<ProcedureCategory, number> = {
  [ProcedureCategory.VACCINE]: 130.00,      // Vacinação dose reforço
  [ProcedureCategory.BATH]: 70.00,          // Banho & Higienização
  [ProcedureCategory.GROOMING]: 90.00,      // Tosa Completa
  [ProcedureCategory.CHECKUP]: 180.00,      // Consulta Preventiva Anual
  [ProcedureCategory.DEWORMING]: 60.00,     // Dose de vermífugo
  [ProcedureCategory.FLEA_TICK]: 100.00,     // Dose de antipulgas
  [ProcedureCategory.EXAM]: 220.00,         // Exame laboratorial recorrente
  [ProcedureCategory.MEDICATION]: 80.00,    // Medicamentos de tratamento
  [ProcedureCategory.OTHER]: 100.00,        // Outros cuidados
};

export interface DashboardStats {
  totals: {
    tutors: number;
    pets: number;
    petsBySpecies: {
      dogs: number;
      cats: number;
    };
  };
  reminders: {
    pending: number;
    sent: number;
    acknowledged: number;
    expired: number;
    cancelled: number;
    total: number;
    conversionRate: number; // Taxa de confirmação dos disparados
  };
  financial: {
    estimatedRevenueRecovered: number; // Faturamento preventivo gerado com base nos retornos confirmados
  };
  monthlyGrowth: {
    month: string; // Ex: "Jan/26"
    count: number;
  }[];
}

export class DashboardService {
  /**
   * Consolida métricas analíticas e de engajamento do tenant corrente (Clínica)
   */
  public async getStats(): Promise<DashboardStats> {
    // Como a execução ocorre no contexto de requisição HTTP, o Prisma Extension injeta
    // automaticamente { clinicId: currentTenant } de forma invisível em todas as queries!
    
    // 1. Busca volumes gerais de forma concorrente
    const [
      totalTutors,
      totalPets,
      dogsCount,
      catsCount,
      remindersCounts
    ] = await Promise.all([
      prisma.tutor.count({ where: { deletedAt: null } }),
      prisma.pet.count({ where: { deletedAt: null } }),
      prisma.pet.count({ where: { species: 'DOG', deletedAt: null } }),
      prisma.pet.count({ where: { species: 'CAT', deletedAt: null } }),
      
      // Busca contagens agrupadas por status de Lembretes
      prisma.reminder.groupBy({
        by: ['status'],
        _count: {
          id: true,
        },
        where: {
          deletedAt: null,
        },
      }),
    ]);

    // 2. Transforma agrupamento de lembretes em mapa plano
    const remindersMap: Record<ReminderStatus, number> = {
      [ReminderStatus.PENDING]: 0,
      [ReminderStatus.SENT]: 0,
      [ReminderStatus.ACKNOWLEDGED]: 0,
      [ReminderStatus.EXPIRED]: 0,
      [ReminderStatus.CANCELLED]: 0,
    };

    remindersCounts.forEach((group) => {
      const status = group.status as ReminderStatus;
      if (remindersMap[status] !== undefined) {
        remindersMap[status] = group._count.id;
      }
    });

    const totalReminders = Object.values(remindersMap).reduce((sum, count) => sum + count, 0);

    // Calculamos a Taxa de Conversão baseada nos lembretes que já foram "enviados"
    // (SENT + ACKNOWLEDGED + EXPIRED). Os PENDING ainda não dispararam, e CANCELLED foram abortados.
    const sentTotal = remindersMap[ReminderStatus.SENT] + 
                      remindersMap[ReminderStatus.ACKNOWLEDGED] + 
                      remindersMap[ReminderStatus.EXPIRED];

    const conversionRate = sentTotal > 0 
      ? parseFloat(((remindersMap[ReminderStatus.ACKNOWLEDGED] / sentTotal) * 100).toFixed(1))
      : 0;

    // 3. Calcula o faturamento estimado recuperado via retornos confirmados (ACKNOWLEDGED)
    // Buscamos os lembretes confirmados e suas respectivas categorias de procedimentos vinculados
    const confirmedReminders = await prisma.reminder.findMany({
      where: {
        status: ReminderStatus.ACKNOWLEDGED,
        deletedAt: null,
      },
      include: {
        procedure: {
          include: {
            procedureType: {
              select: {
                category: true,
              },
            },
          },
        },
      },
    });

    let estimatedRevenueRecovered = 0;
    confirmedReminders.forEach((reminder) => {
      const category = reminder.procedure?.procedureType?.category as ProcedureCategory;
      if (category && TICKET_MEDIO_SIMULADO[category]) {
        estimatedRevenueRecovered += TICKET_MEDIO_SIMULADO[category];
      } else {
        estimatedRevenueRecovered += 100.00; // Fallback para categorias indefinidas
      }
    });

    // 4. Calcula o crescimento histórico de novos Pets cadastrados nos últimos 6 meses
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1); // Inicio do mês de 6 meses atrás
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const petsCreatedRecently = await prisma.pet.findMany({
      where: {
        createdAt: {
          gte: sixMonthsAgo,
        },
        deletedAt: null,
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Agrupa e conta por mês de forma resiliente em código JavaScript
    const monthsOrder: string[] = [];
    const growthMap: Record<string, number> = {};

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
                     .replace('.', ''); // Ex: "mai/26" ou "jun/26"
      monthsOrder.push(label);
      growthMap[label] = 0;
    }

    petsCreatedRecently.forEach((pet) => {
      const label = pet.createdAt.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
                                  .replace('.', '');
      if (growthMap[label] !== undefined) {
        growthMap[label]++;
      }
    });

    const monthlyGrowth = monthsOrder.map((month) => ({
      month,
      count: growthMap[month],
    }));

    logger.info(`[DashboardService] Estatísticas analíticas consolidadas com sucesso.`);

    return {
      totals: {
        tutors: totalTutors,
        pets: totalPets,
        petsBySpecies: {
          dogs: dogsCount,
          cats: catsCount,
        },
      },
      reminders: {
        pending: remindersMap[ReminderStatus.PENDING],
        sent: remindersMap[ReminderStatus.SENT],
        acknowledged: remindersMap[ReminderStatus.ACKNOWLEDGED],
        expired: remindersMap[ReminderStatus.EXPIRED],
        cancelled: remindersMap[ReminderStatus.CANCELLED],
        total: totalReminders,
        conversionRate,
      },
      financial: {
        estimatedRevenueRecovered,
      },
      monthlyGrowth,
    };
  }
}
