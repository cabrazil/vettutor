/**
 * Seed de preços padrão para a clínica piloto do VetTutor
 * Executa: npx ts-node src/scripts/seedPricing.ts
 */
import { prisma } from '../shared/prisma'

const CLINIC_ID = '9ae69bcb-c575-4e00-a73a-01c5b2127ecb' // Clínica Vettutor SP

const defaultPricings = [
  { procedureType: 'Vacina',    averagePrice: 150.00,  description: 'Vacinação anual / reforços' },
  { procedureType: 'Consulta',  averagePrice: 180.00, description: 'Consulta clínica geral' },
  { procedureType: 'Cirurgia',  averagePrice: 950.00, description: 'Procedimento cirúrgico' },
  { procedureType: 'Exame',     averagePrice: 120.00, description: 'Exames laboratoriais e imagem' },
  { procedureType: 'Banho',     averagePrice: 60.00,  description: 'Banho e tosa simples' },
  { procedureType: 'Tosa',      averagePrice: 75.00,  description: 'Tosa completa' },
]

async function main() {
  console.log('🐾 Inserindo preços padrão para a clínica piloto...\n')

  for (const pricing of defaultPricings) {
    const result = await prisma.clinicPricing.upsert({
      where: {
        clinicId_procedureType: {
          clinicId: CLINIC_ID,
          procedureType: pricing.procedureType,
        },
      },
      create: { clinicId: CLINIC_ID, ...pricing },
      update: { averagePrice: pricing.averagePrice, description: pricing.description },
    })
    console.log(`✅ ${result.procedureType}: R$ ${result.averagePrice}`)
  }

  console.log('\n🚀 Preços configurados com sucesso!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
