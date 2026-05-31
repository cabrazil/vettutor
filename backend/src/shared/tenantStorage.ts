import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContext {
  clinicId?: string;
  userId?: string;
}

export const tenantStorage = new AsyncLocalStorage<TenantContext>();

/**
 * Executa uma função dentro do escopo de um tenant específico
 */
export function runWithTenant<T>(context: TenantContext, fn: () => Promise<T>): Promise<T> {
  return tenantStorage.run(context, fn);
}

/**
 * Retorna o clinicId do contexto atual
 */
export function getClinicId(): string | undefined {
  return tenantStorage.getStore()?.clinicId;
}

/**
 * Retorna o userId do contexto atual
 */
export function getUserId(): string | undefined {
  return tenantStorage.getStore()?.userId;
}
