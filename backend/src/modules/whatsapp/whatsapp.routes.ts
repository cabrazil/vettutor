/**
 * whatsapp.routes.ts
 * Rotas do módulo de chatbot conversacional via WhatsApp
 */

import { Router } from 'express'
import { auth } from '../../middleware/auth'
import {
  receberWebhook,
  iniciarSessao,
  listarSessoes,
  pausarSessao,
} from './whatsapp.controller'

const router = Router()

// ─── Rota pública: webhook da Evolution API ───────────────────────
// NÃO requer autenticação (chamado pela Evolution, não pelo usuário logado)
router.post('/webhook', receberWebhook)

// Inicia sessão manualmente (rota pública para testes facilitados com curl)
router.post('/sessions/iniciar', iniciarSessao)

// ─── Rotas autenticadas: gerenciamento de sessões ─────────────────
router.use(auth)

// Lista sessões ativas (Dashboard)
router.get('/sessions', listarSessoes)

// Pausa ou retoma o chatbot para uma sessão
router.patch('/sessions/:id/pause', pausarSessao)

export default router
