import { z } from 'zod'

// Schema de validação de uma linha do CSV do Vertis
export const RetornoCSVRowSchema = z.object({
  id_anim_ctrl_retorno: z.string().transform(Number),
  nom_proprietario: z.string().min(1, 'Nome do proprietário obrigatório'),
  nom_animal: z.string().min(1, 'Nome do animal obrigatório'),
  nom_especie: z.string().optional().default(''),
  nom_raca: z.string().optional().default(''),
  desc_tipo_retorno: z.string().min(1, 'Tipo do retorno obrigatório'),
  desc_situacao: z.string().min(1, 'Situação obrigatória'),
  dat_atendimento: z.string().min(1, 'Data de atendimento obrigatória'),
  dat_retorno: z.string().min(1, 'Data de retorno obrigatória'),
  obs_retorno: z.string().optional().default(''),
  telefone1: z.string().min(8, 'Telefone1 obrigatório'),
  telefone2: z.string().optional().default(''),
  email: z.string().optional().default(''),
  
  // Novos campos de estrutura organizacional/filiais do Vertis (opcionais para manter retrocompatibilidade)
  cod_unid_negoc: z.string().optional().transform(v => v ? Number(v) : null),
  cod_unid_oper: z.string().optional().transform(v => v ? Number(v) : null),
  nom_unid_oper: z.string().optional().default(''),
})

export type RetornoCSVRow = z.infer<typeof RetornoCSVRowSchema>

// Schema para filtros de listagem
export const ListRetornosSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(200).default(50),
  status: z.enum(['PENDING', 'SENT', 'ACKNOWLEDGED', 'EXPIRED', 'CANCELLED']).optional(),
  type: z.string().optional(),
  search: z.string().optional(),
  period: z.string().optional(),
  codUnidOper: z.coerce.number().int().optional(), // Filtro de filial por codigo
})

export type ListRetornosInput = z.infer<typeof ListRetornosSchema>
