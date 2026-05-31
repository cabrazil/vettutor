import fs from 'fs'
import { parse } from 'csv-parse/sync'
import { prisma } from '../../shared/prisma'
import logger from '../../utils/logger'
import { RetornoCSVRowSchema, ListRetornosInput } from './retorno.schema'
import { iniciarSessaoChatbot } from '../whatsapp/whatsapp.service'

// ─── Utilitários ────────────────────────────────────────────────

/**
 * Normaliza número de telefone para o formato internacional 55XXXXXXXXXXX
 * Remove espaços, hífens, parênteses e adiciona DDI 55 se necessário
 */
function normalizePhone(raw: string): string {
  if (!raw) return ''
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 0) return ''
  if (digits.startsWith('55') && digits.length >= 12) return digits
  return `55${digits}`
}

/**
 * Converte data no formato YYYY-MM-DD para objeto Date UTC
 */
function parseDate(raw: string): Date {
  const [year, month, day] = raw.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

// ─── Importador CSV ─────────────────────────────────────────────

export interface ImportResult {
  total: number
  imported: number
  skipped: number
  errors: Array<{ row: number; message: string }>
}

export async function importRetornosFromCSV(
  clinicId: string,
  filePath: string
): Promise<ImportResult> {
  const result: ImportResult = { total: 0, imported: 0, skipped: 0, errors: [] }

  const content = fs.readFileSync(filePath, 'utf-8')

  const records = parse(content, {
    delimiter: ';',
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    trim: true,
  })

  result.total = records.length
  logger.info(`Iniciando importação de ${records.length} registros do Vertis...`)

  for (let i = 0; i < records.length; i++) {
    const raw = records[i]
    const rowNumber = i + 2 // +2 porque começa na linha 2 (linha 1 é o header)

    try {
      const parsed = RetornoCSVRowSchema.safeParse(raw)

      if (!parsed.success) {
        result.errors.push({
          row: rowNumber,
          message: parsed.error.issues.map((e) => e.message).join('; '),
        })
        result.skipped++
        continue
      }

      const row = parsed.data

      // Busca se o registro já existe no banco para aplicar regras de atribuição de ROI
      const existing = await prisma.retorno.findUnique({
        where: {
          clinicId_vertisId: {
            clinicId,
            vertisId: row.id_anim_ctrl_retorno,
          },
        },
      })

      const isCompareceu = row.desc_situacao === 'Compareceu'
      const performedDate = parseDate(row.dat_atendimento)

      if (existing) {
        let newStatus = existing.status
        let effectedAt = existing.effectedAt

        if (isCompareceu) {
          effectedAt = performedDate
          if (existing.status === 'PENDING') {
            // Compareceu espontaneamente -> Cancela lembrete para não disparar no futuro, não conta no ROI
            newStatus = 'CANCELLED'
          } else if (existing.status === 'SENT') {
            // Compareceu motivado -> Confirma o retorno para computar no ROI!
            newStatus = 'ACKNOWLEDGED'
          }
        }

        await prisma.retorno.update({
          where: { id: existing.id },
          data: {
            ownerName: row.nom_proprietario,
            animalName: row.nom_animal,
            vertisSituation: row.desc_situacao,
            dueAt: parseDate(row.dat_retorno),
            notes: row.obs_retorno || null,
            phone1: normalizePhone(row.telefone1),
            phone2: row.telefone2 ? normalizePhone(row.telefone2) : null,
            email: row.email || null,
            status: newStatus,
            effectedAt,
          },
        })
      } else {
        let initialStatus = 'PENDING'
        let effectedAt = null

        if (isCompareceu) {
          // Registro já entra histórico como concluído espontaneamente (não conta no ROI)
          initialStatus = 'CANCELLED'
          effectedAt = performedDate
        }

        await prisma.retorno.create({
          data: {
            clinicId,
            vertisId: row.id_anim_ctrl_retorno,
            ownerName: row.nom_proprietario,
            animalName: row.nom_animal,
            type: row.desc_tipo_retorno,
            vertisSituation: row.desc_situacao,
            performedAt: performedDate,
            dueAt: parseDate(row.dat_retorno),
            notes: row.obs_retorno || null,
            phone1: normalizePhone(row.telefone1),
            phone2: row.telefone2 ? normalizePhone(row.telefone2) : null,
            email: row.email || null,
            status: initialStatus as any, // Cast necessário para compatibilidade do compilador do Prisma
            effectedAt,
          },
        })
      }

      result.imported++
    } catch (err) {
      result.errors.push({
        row: rowNumber,
        message: err instanceof Error ? err.message : 'Erro desconhecido',
      })
      result.skipped++
    }
  }

  logger.info(`Importação concluída: ${result.imported} importados, ${result.skipped} ignorados`)
  return result
}

// ─── Listagem com filtros e paginação ───────────────────────────

export async function listRetornos(clinicId: string, input: ListRetornosInput) {
  const { page, limit, status, type, search, period, codUnidOper } = input
  const skip = (page - 1) * limit

  // Filtro de período temporal de vencimento
  let dueAtFilter = {}
  const now = new Date()
  
  if (period === 'OVERDUE') {
    dueAtFilter = { lt: now }
  } else if (period === 'WEEK') {
    const oneWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    dueAtFilter = { gte: now, lte: oneWeek }
  } else if (period === 'MONTH') {
    const oneMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    dueAtFilter = { gte: now, lte: oneMonth }
  }

  const where = {
    clinicId,
    deletedAt: null,
    type: type ? type : { not: 'Cirurgia' as const },
    ...(status && { status }),
    ...(Object.keys(dueAtFilter).length > 0 && { dueAt: dueAtFilter }),
    ...(codUnidOper !== undefined && { codUnidOper }),
    ...(search && {
      OR: [
        { ownerName: { contains: search, mode: 'insensitive' as const } },
        { animalName: { contains: search, mode: 'insensitive' as const } },
        { phone1: { contains: search } },
      ],
    }),
  }

  const [total, items] = await Promise.all([
    prisma.retorno.count({ where }),
    prisma.retorno.findMany({
      where,
      orderBy: { dueAt: 'asc' },
      skip,
      take: limit,
    }),
  ])

  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ─── Listagem das Filiais (Unidades Operacionais) Disponíveis ─────

export async function getUnidadesOper(clinicId: string) {
  // Busca filiais distintas que existem nos registros da clínica
  const results = await prisma.retorno.findMany({
    where: {
      clinicId,
      deletedAt: null,
      codUnidOper: { not: null },
    },
    distinct: ['codUnidOper'],
    select: {
      codUnidOper: true,
      nomUnidOper: true,
    },
    orderBy: { codUnidOper: 'asc' },
  })

  return results
    .filter(r => r.codUnidOper !== null)
    .map(r => ({
      cod: r.codUnidOper as number,
      nome: r.nomUnidOper || `Unidade ${r.codUnidOper}`,
    }))
}

// ─── Estatísticas para o Dashboard ──────────────────────────────

export async function getRetornoStats(clinicId: string) {
  const [total, pending, sent, acknowledged, expired, pricings, retornosByType] = await Promise.all([
    prisma.retorno.count({ where: { clinicId, type: { not: 'Cirurgia' } } }),
    prisma.retorno.count({ where: { clinicId, status: 'PENDING', type: { not: 'Cirurgia' } } }),
    prisma.retorno.count({ where: { clinicId, status: 'SENT', type: { not: 'Cirurgia' } } }),
    prisma.retorno.count({ where: { clinicId, status: 'ACKNOWLEDGED', type: { not: 'Cirurgia' } } }),
    prisma.retorno.count({ where: { clinicId, status: 'EXPIRED', type: { not: 'Cirurgia' } } }),
    // Busca os preços configurados pela clínica
    prisma.clinicPricing.findMany({ where: { clinicId, isActive: true } }),
    // Agrupa retornos ACKNOWLEDGED por tipo para calcular ROI
    prisma.retorno.groupBy({
      by: ['type'],
      where: { clinicId, status: 'ACKNOWLEDGED', type: { not: 'Cirurgia' } },
      _count: { type: true },
    }),
  ])

  // Calcula ROI estimado cruzando quantidade por tipo × ticket médio
  const priceMap = new Map(pricings.map((p) => [p.procedureType, Number(p.averagePrice)]))
  const estimatedRoi = retornosByType.reduce((acc, group) => {
    const price = priceMap.get(group.type) ?? 0
    return acc + group._count.type * price
  }, 0)

  const conversionRate = total > 0 ? Math.round((acknowledged / total) * 100) : 0

  // Retornos por tipo de procedimento (para o gráfico de pizza)
  const byType = await prisma.retorno.groupBy({
    by: ['type'],
    where: { clinicId, type: { not: 'Cirurgia' } },
    _count: { type: true },
  })

  // Urgência: vencidos, vencendo esta semana, este mês
  const now = new Date()
  const oneWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  const oneMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

  const [overdue, dueThisWeek, dueThisMonth] = await Promise.all([
    prisma.retorno.count({ where: { clinicId, status: 'PENDING', dueAt: { lt: now }, type: { not: 'Cirurgia' } } }),
    prisma.retorno.count({ where: { clinicId, status: 'PENDING', dueAt: { gte: now, lte: oneWeek }, type: { not: 'Cirurgia' } } }),
    prisma.retorno.count({ where: { clinicId, status: 'PENDING', dueAt: { gt: oneWeek, lte: oneMonth }, type: { not: 'Cirurgia' } } }),
  ])

  return {
    // Funil principal
    total, pending, sent, acknowledged, expired, conversionRate,
    // ROI estimado
    estimatedRoi: Math.round(estimatedRoi * 100) / 100,
    // Distribuição por tipo
    byType: byType.map((g) => ({
      type: g.type,
      count: g._count.type,
      avgPrice: priceMap.get(g.type) ?? 0,
    })),
    // Urgência de vencimentos
    urgency: { overdue, dueThisWeek, dueThisMonth },
  }
}

// ─── Disparo de Mensagens de Lembrete via WhatsApp (Evolution API) ───

export interface DisparoResult {
  total: number
  successCount: number
  failedCount: number
  errors: Array<{ id: string; message: string }>
}

export async function dispararRetornos(
  clinicId: string,
  retornoIds: string[]
): Promise<DisparoResult> {
  const result: DisparoResult = { total: retornoIds.length, successCount: 0, failedCount: 0, errors: [] }

  const evolutionUrl = process.env.EVOLUTION_URL || 'https://evolution.br2go.com.br'
  const apiKey = process.env.EVOLUTION_API_KEY || 'NovaSenhaForte887766'
  const instance = process.env.EVOLUTION_INSTANCE || 'vettutor-piloto'

  logger.info(`Iniciando lote de disparo de ${retornoIds.length} retornos via WhatsApp...`)

  for (const id of retornoIds) {
    try {
      const retorno = await prisma.retorno.findFirst({
        where: { id, clinicId, deletedAt: null },
      })

      if (!retorno) {
        result.errors.push({ id, message: 'Retorno não encontrado na clínica' })
        result.failedCount++
        continue
      }

      if (!retorno.phone1) {
        result.errors.push({ id, message: 'Tutor sem telefone principal cadastrado' })
        result.failedCount++
        continue
      }

      // Mensagem personalizada altamente acolhedora sem o link
      const text = `🐾 *VetTutor Informa* 🐾\n\n` +
        `Olá, *${retorno.ownerName}*! Tudo bem?\n\n` +
        `Passando para lembrar que está na hora de cuidar da saúde de *${retorno.animalName}*!\n` +
        `Identificamos que o preventivo de *${retorno.type}* está vencendo.\n\n` +
        `📝 *Detalhes:* ${retorno.notes || 'Retorno Preventivo de Saúde'}\n\n` +
        `Podemos verificar os horários disponíveis para agendamento?\n` +
        `👉 *Responda com SIM para continuarmos ou NÃO para cancelar.*`

      // Disparo real via Evolution API (Texto Padrão - mais seguro que botões nativos)
      const response = await fetch(`${evolutionUrl}/message/sendText/${instance}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey,
        },
        body: JSON.stringify({
          number: retorno.phone1,
          text: text,
        }),
      })

      const responseData = await response.json() as any

      if (!response.ok) {
        throw new Error(responseData.message || `Erro HTTP ${response.status}`)
      }

      // Atualiza o status do retorno para enviado
      await prisma.retorno.update({
        where: { id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
        },
      })

      // Inicia a sessão na máquina de estados para aguardar a resposta do tutor!
      await iniciarSessaoChatbot(id, clinicId, retorno.phone1)

      result.successCount++
    } catch (err) {
      result.errors.push({
        id,
        message: err instanceof Error ? err.message : 'Erro desconhecido ao enviar WhatsApp',
      })
      result.failedCount++
      logger.error(`Falha no disparo do retorno ${id}:`, err)
    }
  }

  logger.info(`Lote concluído: ${result.successCount} enviados com sucesso, ${result.failedCount} falhas.`)
  return result
}

// ─── Métodos Públicos para o Tutor (Sem autenticação) ───────────────

export async function getRetornoByToken(token: string) {
  const retorno = await prisma.retorno.findFirst({
    where: { token, deletedAt: null },
    select: {
      id: true,
      ownerName: true,
      animalName: true,
      type: true,
      dueAt: true,
      notes: true,
      status: true,
    },
  })
  return retorno
}

export async function confirmarRetornoByToken(token: string) {
  const retorno = await prisma.retorno.findFirst({
    where: { token, deletedAt: null },
  })

  if (!retorno) {
    throw new Error('Agendamento de retorno não localizado')
  }

  // Atualiza o status para confirmado (ACKNOWLEDGED)
  const updated = await prisma.retorno.update({
    where: { id: retorno.id },
    data: {
      status: 'ACKNOWLEDGED',
      acknowledgedAt: new Date(),
      effectedAt: new Date(), // Simula comparecimento consolidado
    },
  })

  // Dispara resposta amigável de confirmação automática se o WhatsApp estiver configurado
  try {
    const evolutionUrl = process.env.EVOLUTION_URL || 'https://evolution.br2go.com.br'
    const apiKey = process.env.EVOLUTION_API_KEY || 'NovaSenhaForte887766'
    const instance = process.env.EVOLUTION_INSTANCE || 'vettutor-piloto'

    const text = `✅ *Retorno Confirmado!* ❤️\n\n` +
      `Olá, *${retorno.ownerName}*! Obrigado por confirmar o retorno de *${retorno.animalName}*.\n` +
      `Nosso time já reservou a agenda operacional para vocês.\n\n` +
      `📅 *Procedimento:* ${retorno.type}\n` +
      `📍 *Status:* Agendado e confirmado no sistema.\n\n` +
      `Qualquer dúvida, estamos à disposição! Até breve! 🐾`

    await fetch(`${evolutionUrl}/message/sendText/${instance}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': apiKey,
      },
      body: JSON.stringify({
        number: retorno.phone1,
        text: text,
      }),
    })
  } catch (err) {
    logger.error('Erro ao enviar mensagem de confirmacao de retorno:', err)
  }

  return updated
}



