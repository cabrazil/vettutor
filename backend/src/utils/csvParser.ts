import logger from './logger';

/**
 * Utilitário de parsing robusto de strings CSV
 * Lida com delimitadores automáticos (vírgula ou ponto e vírgula) e campos entre aspas.
 */
export function parseCsv(csvContent: string): Record<string, string>[] {
  const lines = csvContent.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    return [];
  }

  // 1. Detecta o delimitador na linha do cabeçalho
  const headerLine = lines[0];
  const semicolonCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ';' : ',';

  // 2. Extrai e limpa os cabeçalhos
  const headers = parseCsvLine(headerLine, delimiter).map((h) => h.trim());
  const results: Record<string, string>[] = [];

  // 3. Processa cada linha de dados
  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i];
    try {
      const values = parseCsvLine(rawLine, delimiter);
      const record: Record<string, string> = {};

      headers.forEach((header, index) => {
        const val = values[index];
        record[header] = val !== undefined ? val.trim() : '';
      });

      results.push(record);
    } catch (err) {
      logger.error(`[CsvParser] Erro ao parsear linha ${i + 1}: ${rawLine}`, err);
    }
  }

  return results;
}

/**
 * Divide uma linha CSV respeitando aspas duplas (campos que possuem o delimitador interno)
 */
function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let currentToken = '';
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      // Toggle de estado de aspas duplas
      insideQuotes = !insideQuotes;
    } else if (char === delimiter && !insideQuotes) {
      // Encontrou o delimitador fora de aspas. Fecha o token atual.
      result.push(cleanToken(currentToken));
      currentToken = '';
    } else {
      currentToken += char;
    }
  }

  // Adiciona o último token restante
  result.push(cleanToken(currentToken));
  return result;
}

/**
 * Remove aspas externas e espaços sobressalentes
 */
function cleanToken(token: string): string {
  let cleaned = token.trim();
  if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
    cleaned = cleaned.substring(1, cleaned.length - 1).trim();
  }
  return cleaned.replace(/""/g, '"'); // Trata aspas duplas escapadas ("")
}
