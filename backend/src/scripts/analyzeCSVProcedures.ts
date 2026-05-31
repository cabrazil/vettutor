import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

async function main() {
  const csvPath = path.resolve(__dirname, '../../../qry_controle_retornos_br.csv')
  
  if (!fs.existsSync(csvPath)) {
    console.error(`❌ Erro: Arquivo CSV não localizado no caminho: ${csvPath}`)
    process.exit(1)
  }

  console.log('📖 Lendo arquivo CSV...')
  const content = fs.readFileSync(csvPath, 'utf-8')
  
  console.log('⏳ Analisando tipos de procedimentos...')
  const records = parse(content, {
    delimiter: ';',
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    trim: true,
  })

  const typeCounts: Record<string, number> = {}
  
  for (const row of records) {
    const type = row.desc_tipo_retorno || 'Indefinido'
    typeCounts[type] = (typeCounts[type] || 0) + 1
  }

  console.log('\n📊 Relatório de Procedimentos no CSV:')
  console.log('=====================================')
  for (const [type, count] of Object.entries(typeCounts)) {
    const percent = ((count / records.length) * 100).toFixed(2)
    console.log(`🔹 ${type}: ${count} registros (${percent}%)`)
  }
  console.log('=====================================')
  console.log(`Total geral: ${records.length} registros.`)
}

main().catch(console.error)
