import { PrismaClient } from '../../generated/prisma'

const prisma = new PrismaClient()

async function main() {
  console.log(`🧹 Iniciando limpeza de retornos com codUnidNegoc = 127...`)

  const beforeCount = await prisma.retorno.count({
    where: { codUnidNegoc: 127 }
  })
  console.log(`📊 Registros encontrados com codUnidNegoc = 127: ${beforeCount}`)

  const deleteResult = await prisma.retorno.deleteMany({
    where: { codUnidNegoc: 127 }
  })

  console.log(`✅ Sucesso! Deletados ${deleteResult.count} registros.`)
}

main()
  .catch(e => {
    console.error('❌ Erro ao limpar retornos:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
