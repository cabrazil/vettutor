/**
 * updateTestPhones.ts
 * ─────────────────────────────────────────────────────────
 * Atualiza phone1 dos retornos (dueAt >= 2026-03-01)
 * de forma alternada entre os 3 números de teste.
 *
 * Uso:
 *   npx ts-node src/scripts/updateTestPhones.ts          → modo preview (dry-run)
 *   npx ts-node src/scripts/updateTestPhones.ts --apply  → aplica as alterações
 * ─────────────────────────────────────────────────────────
 */

import { prisma } from '../shared/prisma'


const TEST_PHONES = [
  '5511995003018',
  '5511964410637',
  '5511961030450',
]

const DATE_FILTER = new Date('2026-03-01T00:00:00.000Z')
const UNID_NEGOC   = 89

async function main() {
  const isDryRun = !process.argv.includes('--apply')

  if (isDryRun) {
    console.log('\n⚠️  MODO DRY-RUN — nenhuma alteração será feita.')
    console.log('   Para aplicar, rode com --apply\n')
  } else {
    console.log('\n🚀 MODO APPLY — alterações serão gravadas no banco.\n')
  }

  // Busca os retornos elegíveis ordenados por id (determinístico para o rodízio)
  const retornos = await prisma.retorno.findMany({
    where: {
      dueAt: { gte: DATE_FILTER },
      codUnidNegoc: UNID_NEGOC,
      deletedAt: null,
    },
    select: { id: true, ownerName: true, animalName: true, phone1: true, dueAt: true },
    orderBy: { id: 'asc' },
  })

  console.log(`📋 Retornos elegíveis (codUnidNegoc=${UNID_NEGOC}, dueAt >= 2026-03-01): ${retornos.length}\n`)

  // Preview das primeiras 10 linhas
  console.log('Amostra das primeiras 10 alterações:')
  console.log('─'.repeat(80))
  console.log(`${'#'.padEnd(5)} ${'Tutor'.padEnd(25)} ${'Animal'.padEnd(15)} ${'Phone atual'.padEnd(18)} → Novo phone`)
  console.log('─'.repeat(80))

  for (let i = 0; i < Math.min(10, retornos.length); i++) {
    const r = retornos[i]
    const newPhone = TEST_PHONES[i % TEST_PHONES.length]
    console.log(
      `${String(i + 1).padEnd(5)} ` +
      `${r.ownerName.substring(0, 24).padEnd(25)} ` +
      `${r.animalName.substring(0, 14).padEnd(15)} ` +
      `${r.phone1.padEnd(18)} → ${newPhone}`
    )
  }

  if (retornos.length > 10) {
    console.log(`... e mais ${retornos.length - 10} registros.`)
  }

  // Distribuição dos phones
  console.log('\n📊 Distribuição esperada:')
  TEST_PHONES.forEach((phone, idx) => {
    const count = retornos.filter((_, i) => i % TEST_PHONES.length === idx).length
    console.log(`  ${phone}: ${count} registros`)
  })

  if (isDryRun) {
    console.log('\n✅ Dry-run concluído. Rode com --apply para aplicar.\n')
    return
  }

  // Aplica com 3 UPDATEs SQL usando ROW_NUMBER para rodízio (muito mais rápido)
  console.log('\n⏳ Aplicando via SQL direto (3 queries)...')

  const phone0 = TEST_PHONES[0]
  const phone1 = TEST_PHONES[1]
  const phone2 = TEST_PHONES[2]

  // Query base: CTE com row_number ordenado por id para o rodízio determinístico
  const result0 = await prisma.$executeRaw`
    UPDATE retornos
    SET phone1 = ${phone0}, "updatedAt" = NOW()
    WHERE id IN (
      SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
        FROM retornos
        WHERE "dueAt" >= ${DATE_FILTER}
          AND "codUnidNegoc" = ${UNID_NEGOC}
          AND "deletedAt" IS NULL
      ) ranked
      WHERE rn % 3 = 1
    )
  `

  console.log(`  ✔ Phone 0 (${phone0}): ${result0} registros`)

  const result1 = await prisma.$executeRaw`
    UPDATE retornos
    SET phone1 = ${phone1}, "updatedAt" = NOW()
    WHERE id IN (
      SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
        FROM retornos
        WHERE "dueAt" >= ${DATE_FILTER}
          AND "codUnidNegoc" = ${UNID_NEGOC}
          AND "deletedAt" IS NULL
      ) ranked
      WHERE rn % 3 = 2
    )
  `

  console.log(`  ✔ Phone 1 (${phone1}): ${result1} registros`)

  const result2 = await prisma.$executeRaw`
    UPDATE retornos
    SET phone1 = ${phone2}, "updatedAt" = NOW()
    WHERE id IN (
      SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
        FROM retornos
        WHERE "dueAt" >= ${DATE_FILTER}
          AND "codUnidNegoc" = ${UNID_NEGOC}
          AND "deletedAt" IS NULL
      ) ranked
      WHERE rn % 3 = 0
    )
  `

  console.log(`  ✔ Phone 2 (${phone2}): ${result2} registros`)

  const total = Number(result0) + Number(result1) + Number(result2)

  console.log('\n─'.repeat(50))
  console.log(`✅ Concluído!`)
  console.log(`   Total atualizado: ${total} registros`)
  console.log('─'.repeat(50) + '\n')
}

main()
  .catch(err => {
    console.error('Erro fatal:', err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
