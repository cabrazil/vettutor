import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  orderBy: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}

export function buildPaginationArgs(params: PaginationInput) {
  return {
    skip: (params.page - 1) * params.perPage,
    take: params.perPage,
  };
}

export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  params: PaginationInput,
): PaginatedResult<T> {
  return {
    data,
    meta: {
      page: params.page,
      perPage: params.perPage,
      total,
      totalPages: Math.ceil(total / params.perPage),
    },
  };
}
