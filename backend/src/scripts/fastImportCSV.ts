import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'
import { PrismaClient } from '../../generated/prisma'
import { RetornoCSVRowSchema } from '../modules/retornos/retorno.schema'
const prisma = new PrismaClient({ log: ['error'] })

function normalizePhone(raw: string): string {
  if (!raw) return ''
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 0) return ''
  if (digits.startsWith('55') && digits.length >= 12) return digits
  return `55${digits}`
}

function parseDate(raw: string): Date {
  const [year, month, day] = raw.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

// Mapeamento fixo: cod_unid_negoc Vertis → clinicId VetTutor
const UNID_NEGOC_TO_CLINIC: Record<number, string> = {
  89:  '9ae69bcb-c575-4e00-a73a-01c5b2127ecb', // Hospital Veterinário Cães e Gatos 24H
  127: '51b83518-71de-48f5-a8ab-7dbdb08885d2', // Vet Popular Hospital 24H
}

async function main() {
  // Define o CSV padrão ou lê via argumento --file=nome_do_arquivo.csv
  let csvName = '89_qry_controle_retornos_br.csv'
  const fileArg = process.argv.find(arg => arg.startsWith('--file='))
  if (fileArg) {
    csvName = fileArg.split('=')[1]
  }

  let csvPath = path.resolve(__dirname, `../../../${csvName}`)
  if (!fs.existsSync(csvPath)) {
    // Fallback para o arquivo clássico
    csvPath = path.resolve(__dirname, '../../../qry_controle_retornos_br.csv')
  }

  // Permite sobrescrever via --clinicId=<uuid> ou usa o mapeamento padrão
  const clinicIdArg = process.argv.find(arg => arg.startsWith('--clinicId='))
  let clinicId: string
  if (clinicIdArg) {
    clinicId = clinicIdArg.split('=')[1]
    console.log(`🏥 clinicId fornecido via argumento: ${clinicId}`)
  } else {
    // Detecta a unidade de negócio pelo nome do arquivo (ex: 127_qry... → 127)
    const unidMatch = csvName.match(/^(\d+)_/)
    const unidNegoc = unidMatch ? parseInt(unidMatch[1]) : 89
    clinicId = UNID_NEGOC_TO_CLINIC[unidNegoc] ?? '9ae69bcb-c575-4e00-a73a-01c5b2127ecb'
    console.log(`🏥 clinicId detectado pelo arquivo (unid_negoc=${unidNegoc}): ${clinicId}`)
  }

  // Filtra celulares de teste (ignora flags --file= e --clinicId=)
  const testPhoneArgs = process.argv.slice(2).filter(
    arg => !arg.startsWith('--file=') && !arg.startsWith('--clinicId=')
  )
  const mockActive = testPhoneArgs.length > 0
  const testPhones: string[] = []

  if (mockActive) {
    console.log(`🛡️  Segurança Ativa: Telefones e E-mails serão Mockados na importação!`)
    testPhoneArgs.forEach((arg, index) => {
      const normalized = normalizePhone(arg)
      testPhones.push(normalized)
      console.log(`🔹 Celular de Teste ${String.fromCharCode(65 + index)}: ${normalized}`)
    })
  } else {
    console.log(`⚠️  ATENÇÃO: A importação será executada com os telefones e e-mails reais do arquivo!`)
  }

  if (!fs.existsSync(csvPath)) {
    console.error(`❌ Erro: Nenhum arquivo CSV localizado! Tentou: ${csvName} e qry_controle_retornos_br.csv`)
    process.exit(1)
  }

  console.log(`\n📖 Lendo arquivo CSV de 18MB...`)
  const content = fs.readFileSync(csvPath, 'utf-8')
  
  console.log(`⏳ Parseando CSV e delimitadores...`)
  const records = parse(content, {
    delimiter: ';',
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    trim: true,
  })

  const total = records.length
  console.log(`✅ CSV lido com sucesso! ${total} registros detectados.`)

  console.log(`\n🔍 Carregando registros existentes do Supabase para conciliação veloz em memória...`)
  const existingRetornos = await prisma.retorno.findMany({
    where: { clinicId },
    select: {
      vertisId: true,
      status: true,
      effectedAt: true,
    }
  })
  
  const existingMap = new Map(existingRetornos.map(r => [r.vertisId, r]))
  console.log(`   Mapeados ${existingMap.size} registros existentes em memória para busca O(1).`)
  console.log(`\n🚀 Iniciando gravação otimizada no Supabase (batches de 200)...`)

  let successCount = 0
  let errorCount = 0
  
  const batchSize = 200
  let batch = []

  const startTime = Date.now()

  for (let i = 0; i < total; i++) {
    const raw = records[i]
    const rowNumber = i + 2

    // Valida a estrutura com o Zod
    const parsed = RetornoCSVRowSchema.safeParse(raw)
    if (!parsed.success) {
      errorCount++
      if (errorCount <= 5) {
        console.error(`❌ Erro na linha ${rowNumber}:`, parsed.error.issues.map((e: any) => e.message).join('; '))
      }
      continue
    }

    const row = parsed.data

    // Define os telefones e email (real ou mockado)
    let selectedPhone1 = normalizePhone(row.telefone1)
    let selectedPhone2 = row.telefone2 ? normalizePhone(row.telefone2) : null
    let selectedEmail = row.email || null

    if (mockActive) {
      // Intercala os números de teste de forma dinâmica entre todos os telefones fornecidos
      selectedPhone1 = testPhones[i % testPhones.length]
      selectedPhone2 = null
      selectedEmail = `teste-proprietario-${i}@vettutor.com`
    }

    const isCompareceu = row.desc_situacao === 'Compareceu'
    const performedDate = parseDate(row.dat_atendimento)
    const existing = existingMap.get(row.id_anim_ctrl_retorno)

    let finalStatus = 'PENDING'
    let finalEffectedAt = null

    if (existing) {
      finalStatus = existing.status
      finalEffectedAt = existing.effectedAt
      if (isCompareceu) {
        finalEffectedAt = performedDate
        if (existing.status === 'PENDING') {
          // Compareceu de forma espontânea -> Cancela para sumir do funil ativo e não inflar o ROI
          finalStatus = 'CANCELLED'
        } else if (existing.status === 'SENT') {
          // Compareceu após disparo do VetTutor -> Confirmado e atribuído ao ROI!
          finalStatus = 'ACKNOWLEDGED'
        }
      }
    } else {
      if (isCompareceu) {
        // Registro histórico novo já entra como concluído espontaneamente (não conta no ROI)
        finalStatus = 'CANCELLED'
        finalEffectedAt = performedDate
      }
    }

    // Adiciona o upsert para o lote
    batch.push({
      item: {
        vertisId: row.id_anim_ctrl_retorno,
        clinicId,
        ownerName: row.nom_proprietario,
        animalName: row.nom_animal,
        type: row.desc_tipo_retorno,
        vertisSituation: row.desc_situacao,
        performedAt: performedDate,
        dueAt: parseDate(row.dat_retorno),
        notes: row.obs_retorno || null,
        phone1: selectedPhone1,
        phone2: selectedPhone2,
        email: selectedEmail,
        status: finalStatus as any,
        effectedAt: finalEffectedAt,
        // Filiais / Unidades
        codUnidNegoc: row.cod_unid_negoc || null,
        codUnidOper: row.cod_unid_oper || null,
        nomUnidOper: row.nom_unid_oper || null,
      },
      finalStatus,
      finalEffectedAt
    })

    // Executa em blocos para evitar sobrecarregar o banco
    if (batch.length >= batchSize || i === total - 1) {
      try {
        await prisma.$transaction(
          batch.map(b => 
            prisma.retorno.upsert({
              where: {
                clinicId_vertisId: {
                  clinicId: b.item.clinicId,
                  vertisId: b.item.vertisId
                }
              },
              create: b.item,
              update: {
                ownerName: b.item.ownerName,
                animalName: b.item.animalName,
                vertisSituation: b.item.vertisSituation,
                dueAt: b.item.dueAt,
                notes: b.item.notes,
                phone1: b.item.phone1,
                phone2: b.item.phone2,
                email: b.item.email,
                status: b.finalStatus as any,
                effectedAt: b.finalEffectedAt,
                codUnidNegoc: b.item.codUnidNegoc,
                codUnidOper: b.item.codUnidOper,
                nomUnidOper: b.item.nomUnidOper,
              }
            })
          )
        )
        successCount += batch.length
      } catch (err) {
        console.error(`❌ Falha ao processar bloco no banco:`, err)
        errorCount += batch.length
      }
      
      batch = []
      
      // Imprime o progresso em tempo real
      const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(1)
      const percent = ((i / total) * 100).toFixed(0)
      process.stdout.write(`⚡ Progresso: [${percent}%] - ${i + 1}/${total} registros processados em ${elapsedSeconds}s...\r`)
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log(`\n\n======================================================`)
  console.log(`🎉 IMPORTAÇÃO MASSIVA CONCLUÍDA EM ${duration}s!`)
  console.log(`🟢 Registros gravados/atualizados: ${successCount}`)
  console.log(`🟡 Registros pulados/erros: ${errorCount}`)
  console.log(`======================================================\n`)
}

main()
  .catch(err => console.error('❌ Erro crítico no importador massivo:', err))
  .finally(async () => {
    await prisma.$disconnect()
  })
