import { prisma } from '../shared/prisma'

function formatPhone(raw: string): string {
  const clean = raw.replace(/\D/g, '')
  return clean.startsWith('55') ? clean : `55${clean}`
}

async function main() {
  const phone1Arg = process.argv[2]
  const phone2Arg = process.argv[3]

  if (!phone1Arg) {
    console.error('❌ Erro: Por favor, forneça pelo menos um número de telefone.')
    console.error('Exemplo 1 (Todos para seu telefone):')
    console.error('npx tsx src/scripts/updateMockPhones.ts "11987654321"')
    console.error('Exemplo 2 (Intercalado com Ronaldo):')
    console.error('npx tsx src/scripts/updateMockPhones.ts "11987654321" "11999998888"')
    process.exit(1)
  }

  const phone1 = formatPhone(phone1Arg)
  
  if (phone2Arg) {
    const phone2 = formatPhone(phone2Arg)
    console.log(`⚡ Intercalando telefones de teste do Piloto:`)
    console.log(`🔹 Telefone A (Você): ${phone1}`)
    console.log(`🔸 Telefone B (Ronaldo): ${phone2}`)

    // Busca todos os retornos do piloto
    const retornos = await prisma.retorno.findMany({
      where: {
        clinicId: '9ae69bcb-c575-4e00-a73a-01c5b2127ecb',
        deletedAt: null,
      },
      orderBy: { id: 'asc' },
    })

    let countA = 0
    let countB = 0

    // Intercala o telefone nos retornos
    for (let i = 0; i < retornos.length; i++) {
      const selectedPhone = i % 2 === 0 ? phone1 : phone2
      if (i % 2 === 0) countA++
      else countB++

      await prisma.retorno.update({
        where: { id: retornos[i].id },
        data: { phone1: selectedPhone },
      })
    }

    console.log(`✅ Sucesso! Intercalação concluída:`)
    console.log(`🎉 ${countA} registros associados ao seu celular de teste.`)
    console.log(`🎉 ${countB} registros associados ao celular do Ronaldo.`)
  } else {
    console.log(`⚡ Atualizando todos os telefones do piloto para o seu número: ${phone1}`)

    const result = await prisma.retorno.updateMany({
      where: {
        clinicId: '9ae69bcb-c575-4e00-a73a-01c5b2127ecb',
        deletedAt: null,
      },
      data: {
        phone1: phone1,
      },
    })

    console.log(`✅ Sucesso! ${result.count} retornos do piloto foram atualizados com o seu celular de teste.`)
  }

  console.log('\nAgora vocês dois podem acompanhar os disparos de campanhas reais em tempo real!')
}

main()
  .catch((err) => {
    console.error('❌ Ocorreu um erro ao atualizar os telefones:', err)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
