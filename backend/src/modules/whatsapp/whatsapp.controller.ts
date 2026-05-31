/**
 * whatsapp.controller.ts
 * ─────────────────────────────────────────────────────────────────
 * Controller das rotas do módulo WhatsApp:
 *  POST /api/webhooks/whatsapp  → recebe mensagens da Evolution API
 *  GET  /api/webhooks/whatsapp/sessions → lista sessões ativas
 *  POST /api/webhooks/whatsapp/sessions/:id/pause → pausa/retoma chatbot
 * ─────────────────────────────────────────────────────────────────
 */

import { Request, Response, NextFunction } from 'express'
import logger from '../../utils/logger'
import {
  processIncomingMessage,
  iniciarSessaoChatbot,
  togglePauseSessao,
  listarSessoesAtivas,
  IncomingMessage,
} from './whatsapp.service'

// ─── Helpers ─────────────────────────────────────────────────────

/**
 * Extrai o conteúdo de texto de qualquer tipo de mensagem Evolution.
 * Suporta: conversation, extendedTextMessage, buttonsResponseMessage, templateButtonReplyMessage
 */
function extractTextFromEvolutionPayload(data: any): { phone: string; text: string; type: IncomingMessage['type'] } | null {
  try {
    // Formato padrão da Evolution API v2
    const messageData = data?.data?.message || data?.message
    const from: string = data?.data?.key?.remoteJid || data?.key?.remoteJid || ''

    // Remove o sufixo @s.whatsapp.net e garante apenas dígitos
    const phone = from.replace('@s.whatsapp.net', '').replace(/\D/g, '')
    if (!phone) return null

    // Texto simples
    const text =
      messageData?.conversation ||
      messageData?.extendedTextMessage?.text ||
      messageData?.buttonsResponseMessage?.selectedDisplayText ||
      messageData?.templateButtonReplyMessage?.selectedDisplayText ||
      messageData?.listResponseMessage?.title ||
      ''

    if (!text) return null

    const type: IncomingMessage['type'] =
      messageData?.buttonsResponseMessage ? 'button' :
      messageData?.listResponseMessage ? 'interactive' :
      'text'

    return { phone, text, type }
  } catch {
    return null
  }
}

// ─── Controllers ─────────────────────────────────────────────────

/**
 * POST /api/webhooks/whatsapp
 * Recebe o payload da Evolution API (webhook de entrada).
 * Retorna 200 imediatamente para não bloquear a fila da Evolution.
 */
export async function receberWebhook(req: Request, res: Response, _next: NextFunction) {
  // Responde 200 imediatamente (padrão webhooks assíncronos)
  res.status(200).json({ received: true })

  try {
    const payload = req.body

    // Ignora mensagens enviadas pelo próprio bot (fromMe)
    const isFromMe = payload?.data?.key?.fromMe || payload?.key?.fromMe
    if (isFromMe) return

    // Ignora eventos que não são de mensagem recebida
    const event = payload?.event || payload?.type
    if (event && !['messages.upsert', 'message'].includes(event)) return

    const parsed = extractTextFromEvolutionPayload(payload)
    if (!parsed) {
      logger.info('[Webhook] Payload sem texto legível. Ignorando.')
      return
    }

    logger.info(`[Webhook] Mensagem recebida de ${parsed.phone}: "${parsed.text}"`)

    // Obtém clinicId do header customizado ou do .env (piloto)
    // Em produção multi-tenant, cada instância Evolution terá seu próprio webhook
    const clinicId = (req.headers['x-clinic-id'] as string) || process.env.PILOT_CLINIC_ID || ''

    if (!clinicId) {
      logger.warn('[Webhook] clinicId não identificado. Configure PILOT_CLINIC_ID no .env')
      return
    }

    // Processa a mensagem de forma assíncrona (res já foi enviado)
    await processIncomingMessage(clinicId, parsed)
  } catch (err) {
    logger.error('[Webhook] Erro ao processar mensagem recebida:', err)
  }
}

/**
 * POST /api/webhooks/whatsapp/iniciar
 * Inicia manualmente uma sessão de chatbot para um retorno.
 * Usado pelo controller de retornos após o disparo da mensagem inicial.
 */
export async function iniciarSessao(req: Request, res: Response, next: NextFunction) {
  try {
    const { retornoId, phone } = req.body
    const clinicId = ((req as any).user?.clinicId || req.headers['x-clinic-id']) as string

    if (!retornoId || !phone || !clinicId) {
      res.status(400).json({ success: false, error: { message: 'retornoId, phone e x-clinic-id são obrigatórios' } })
      return
    }

    await iniciarSessaoChatbot(retornoId, clinicId, phone)
    res.json({ success: true, data: { message: 'Sessão de chatbot iniciada' } })
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/webhooks/whatsapp/sessions
 * Lista todas as sessões ativas (para o Dashboard da clínica).
 */
export async function listarSessoes(req: Request, res: Response, next: NextFunction) {
  try {
    const clinicId = (req as any).user?.clinicId
    const sessoes = await listarSessoesAtivas(clinicId)
    res.json({ success: true, data: sessoes })
  } catch (err) {
    next(err)
  }
}

/**
 * PATCH /api/webhooks/whatsapp/sessions/:id/pause
 * Pausa ou retoma o chatbot para uma sessão específica.
 * Body: { paused: true | false }
 */
export async function pausarSessao(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params
    const { paused } = req.body

    if (typeof paused !== 'boolean') {
      res.status(400).json({ success: false, error: { message: '"paused" deve ser true ou false' } })
      return
    }

    await togglePauseSessao(id, paused)
    res.json({ success: true, data: { message: `Chatbot ${paused ? 'pausado' : 'retomado'} com sucesso` } })
  } catch (err) {
    next(err)
  }
}
