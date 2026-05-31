import { PrismaClient } from '../../generated/prisma';
import { tenantStorage } from './tenantStorage';

// Instância base não-estendida do Prisma
const basePrisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? ['error', 'warn']
    : ['error'],
});

/**
 * Prisma Client estendido com suporte nativo a:
 * 1. Isolamento Multi-Tenant automático por clinicId
 * 2. Soft Delete automático (filtra registros com deletedAt !== null)
 */
export const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ model, operation, args: rawArgs, query }) {
        const args = rawArgs as any;

        // Ignora HealthCheck pois não possui clinicId nem deletedAt
        if (model === 'HealthCheck') {
          return query(rawArgs);
        }

        // ----------------------------------------------------
        // 1. Tratamento de Soft Delete (filtra deletedAt = null)
        // ----------------------------------------------------
        if (
          operation.startsWith('find') ||
          operation === 'count' ||
          operation === 'update' ||
          operation === 'updateMany' ||
          operation === 'delete' ||
          operation === 'deleteMany'
        ) {
          args.where = args.where || {};
          
          // Se não houver uma consulta explícita por deletedAt, filtra apenas os ativos
          if (args.where.deletedAt === undefined) {
            args.where.deletedAt = null;
          }
        }

        // ----------------------------------------------------
        // 2. Tratamento de Isolamento Multi-Tenant
        // ----------------------------------------------------
        // Ignora Clinic no isolamento pois ela representa o próprio Tenant
        if (model !== 'Clinic') {
          const store = tenantStorage.getStore();
          const clinicId = store?.clinicId;

          if (clinicId) {
            // Inicializa where apenas para operações compatíveis
            if (
              operation.startsWith('find') ||
              operation === 'count' ||
              operation === 'update' ||
              operation === 'updateMany' ||
              operation === 'delete' ||
              operation === 'deleteMany'
            ) {
              args.where = args.where || {};
            }

            // Queries de leitura/escrita específicas
            if (
              operation.startsWith('find') ||
              operation === 'count' ||
              operation === 'update' ||
              operation === 'delete'
            ) {
              args.where.clinicId = clinicId;
            }

            // Operações em lote (updateMany, deleteMany)
            if (operation === 'updateMany' || operation === 'deleteMany') {
              args.where.clinicId = clinicId;
            }

            // Inserções simples
            if (operation === 'create') {
              args.data = args.data || {};
              args.data.clinicId = clinicId;
            }

            // Inserções em lote
            if (operation === 'createMany') {
              if (args.data) {
                if (Array.isArray(args.data)) {
                  args.data = args.data.map((item: any) => ({
                    ...item,
                    clinicId,
                  }));
                } else {
                  args.data.clinicId = clinicId;
                }
              }
            }

            // Conexão e Upserts
            if (operation === 'upsert') {
              args.create = args.create || {};
              args.create.clinicId = clinicId;
              args.update = args.update || {};
              args.update.clinicId = clinicId;
            }
          }
        }

        // ----------------------------------------------------
        // 3. Substituição da operação de Delete real por Soft Delete
        // ----------------------------------------------------
        if (operation === 'delete') {
          return (basePrisma as any)[model].update({
            where: args.where,
            data: { deletedAt: new Date() },
          });
        }

        if (operation === 'deleteMany') {
          return (basePrisma as any)[model].updateMany({
            where: args.where,
            data: { deletedAt: new Date() },
          });
        }

        return query(args);
      },
    },
  },
});

export default prisma;
export type ExtendedPrismaClient = typeof prisma;
