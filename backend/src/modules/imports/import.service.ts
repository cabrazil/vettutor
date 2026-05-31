import { prisma } from '../../shared/prisma';
import { parseCsv } from '../../utils/csvParser';
import { importCsvRowSchema } from './import.schema';
import logger from '../../utils/logger';

export interface ImportErrorDetail {
  line: number;
  error: string;
  data: Record<string, string>;
}

export interface ImportResult {
  totalLines: number;
  successCount: number;
  errorCount: number;
  errors: ImportErrorDetail[];
}

export class ImportService {
  /**
   * Importa em lote tutores e pets a partir de uma planilha CSV
   */
  public async importCsv(clinicId: string, csvContent: string): Promise<ImportResult> {
    const rawRows = parseCsv(csvContent);
    const totalLines = rawRows.length;

    let successCount = 0;
    let errorCount = 0;
    const errors: ImportErrorDetail[] = [];

    logger.info(`[ImportService] Iniciando processamento de CSV para a clínica ${clinicId} (${totalLines} linhas detectadas)`);

    for (let i = 0; i < rawRows.length; i++) {
      const rawRow = rawRows[i];
      const lineNumber = i + 2; // Cabeçalho é a linha 1, dados começam na linha 2

      try {
        // 1. Valida a linha usando o Zod Schema
        const parseResult = importCsvRowSchema.safeParse(rawRow);

        if (!parseResult.success) {
          const errorMessages = parseResult.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(' | ');
          errors.push({
            line: lineNumber,
            error: errorMessages,
            data: rawRow,
          });
          errorCount++;
          continue;
        }

        const data = parseResult.data;

        // 2. Executa o cadastro em transação isolada por linha (tolerante a erros em outras linhas)
        await prisma.$transaction(async (tx) => {
          let tutor = null;

          // Busca inteligente para evitar duplicar tutores na mesma clínica
          if (data.tutorCpf) {
            tutor = await tx.tutor.findFirst({
              where: {
                clinicId,
                cpf: data.tutorCpf,
                deletedAt: null,
              },
            });
          }

          if (!tutor && data.tutorEmail) {
            tutor = await tx.tutor.findFirst({
              where: {
                clinicId,
                email: data.tutorEmail,
                deletedAt: null,
              },
            });
          }

          // Se não encontrou tutor, cria um novo
          if (!tutor) {
            tutor = await tx.tutor.create({
              data: {
                clinicId,
                name: data.tutorName,
                email: data.tutorEmail || undefined,
                phone: data.tutorPhone || '',
                cpf: data.tutorCpf || undefined,
                address: data.tutorAddress || undefined,
              },
            });
          }

          // Cria o pet associado ao tutor encontrado ou criado
          await tx.pet.create({
            data: {
              clinicId,
              tutorId: tutor.id,
              name: data.petName,
              species: data.petSpecies,
              breed: data.petBreed || undefined,
              birthDate: data.petBirthDate || undefined,
              weight: data.petWeight || undefined,
              sex: data.petSex,
            },
          });
        });

        successCount++;
      } catch (err: any) {
        logger.error(`[ImportService] Erro ao processar linha ${lineNumber} no banco:`, err);
        errors.push({
          line: lineNumber,
          error: err.message || 'Erro interno no banco de dados ao salvar registros.',
          data: rawRow,
        });
        errorCount++;
      }
    }

    logger.info(`[ImportService] Fim do processamento de CSV: ${successCount} sucessos, ${errorCount} erros.`);

    return {
      totalLines,
      successCount,
      errorCount,
      errors,
    };
  }
}
