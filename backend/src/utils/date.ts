/**
 * Utilitários de data para o sistema de procedimentos e lembretes
 */

/**
 * Adiciona dias a uma data
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Calcula a próxima data de vencimento com base na data do procedimento
 * e no intervalo em dias do tipo de procedimento
 */
export function calculateNextDueDate(
  performedAt: Date,
  intervalDays: number,
): Date {
  return addDays(performedAt, intervalDays);
}

/**
 * Verifica se uma data já venceu
 */
export function isOverdue(dueDate: Date): boolean {
  return new Date() > dueDate;
}

/**
 * Calcula quantos dias faltam para o vencimento
 * Retorna negativo se já venceu
 */
export function daysUntilDue(dueDate: Date): number {
  const now = new Date();
  const diffTime = dueDate.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Retorna o início do dia (00:00:00)
 */
export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Retorna o fim do dia (23:59:59)
 */
export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

/**
 * Formata data para exibição pt-BR
 */
export function formatDateBR(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
