import { Response, NextFunction } from 'express'
import { AuthenticatedRequest, ApiResponse } from '../../shared/types'
import { TenantError } from '../../shared/errors'
import { importRetornosFromCSV, listRetornos, getRetornoStats, dispararRetornos, getRetornoByToken, confirmarRetornoByToken, getUnidadesOper } from './retorno.service'
import { ListRetornosSchema } from './retorno.schema'

// POST /api/retornos/import
export async function importRetornos(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const clinicId = req.clinicId
    if (!clinicId) throw new TenantError()

    const file = (req as any).file
    if (!file) {
      res.status(400).json({ success: false, error: { message: 'Arquivo CSV não enviado' } } as ApiResponse)
      return
    }

    const result = await importRetornosFromCSV(clinicId, file.path)

    res.status(200).json({
      success: true,
      data: { message: `Importação concluída: ${result.imported} registros importados`, result },
    } as ApiResponse)
  } catch (err) {
    next(err)
  }
}

// GET /api/retornos
export async function getRetornos(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const clinicId = req.clinicId
    if (!clinicId) throw new TenantError()

    const input = ListRetornosSchema.parse(req.query)
    const data = await listRetornos(clinicId, input)

    res.status(200).json({ success: true, data } as ApiResponse)
  } catch (err) {
    next(err)
  }
}

// GET /api/retornos/stats
export async function getStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const clinicId = req.clinicId
    if (!clinicId) throw new TenantError()

    const stats = await getRetornoStats(clinicId)
    res.status(200).json({ success: true, data: stats } as ApiResponse)
  } catch (err) {
    next(err)
  }
}

// POST /api/retornos/disparar
export async function postDisparar(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const clinicId = req.clinicId
    if (!clinicId) throw new TenantError()

    const { ids } = req.body
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ success: false, error: { message: 'IDs de retornos inválidos ou ausentes' } } as ApiResponse)
      return
    }

    const result = await dispararRetornos(clinicId, ids)
    res.status(200).json({ success: true, data: result } as ApiResponse)
  } catch (err) {
    next(err)
  }
}

// GET /api/retornos/public/:token — Detalhes públicos do retorno
export async function getRetornoPublic(req: any, res: Response, next: NextFunction): Promise<void> {
  try {
    const { token } = req.params
    const data = await getRetornoByToken(token)

    if (!data) {
      res.status(404).json({ success: false, error: { message: 'Lembrete de retorno não localizado' } } as ApiResponse)
      return
    }

    res.status(200).json({ success: true, data } as ApiResponse)
  } catch (err) {
    next(err)
  }
}

// POST /api/retornos/public/:token/confirmar — Confirmação pública
export async function confirmarRetornoPublic(req: any, res: Response, next: NextFunction): Promise<void> {
  try {
    const { token } = req.params
    const result = await confirmarRetornoByToken(token)
    res.status(200).json({ success: true, data: result } as ApiResponse)
  } catch (err) {
    next(err)
  }
}
// GET /api/retornos/unidades — Lista filiais/unidades operacionais disponíveis
export async function getUnidades(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const clinicId = req.clinicId
    if (!clinicId) throw new TenantError()

    const data = await getUnidadesOper(clinicId)
    res.status(200).json({ success: true, data } as ApiResponse)
  } catch (err) {
    next(err)
  }
}
