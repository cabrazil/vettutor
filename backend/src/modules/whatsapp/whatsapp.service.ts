/**
 * whatsapp.service.ts
 * ─────────────────────────────────────────────────────────────────
 * Cérebro do chatbot conversacional via WhatsApp.
 *
 * Responsabilidades:
 *  1. Receber a mensagem do tutor (via webhook da Evolution API)
 *  2. Localizar a ChatSession ativa associada ao número
 *  3. Processar a resposta de acordo com o estado atual da sessão
 *  4. Chamar o Vertis (real ou mock) conforme configuração
 *  5. Enviar a próxima mensagem ao tutor via Evolution API
 * ─────────────────────────────────────────────────────────────────
 */

import { prisma } from '../../shared/prisma'
import logger from '../../utils/logger'
import {
  getSlotsMock,
  reservarSlotMock,
  confirmarSlotMock,
  cancelarReservaMock,
  SlotDisponivel,
} from './vertis.mock'

// ─── Config: Evolution API ───────────────────────────────────────

const EVOLUTION_URL = process.env.EVOLUTION_URL || 'https://evolution.br2go.com.br'
const API_KEY       = process.env.EVOLUTION_API_KEY || ''
const INSTANCE      = process.env.EVOLUTION_INSTANCE || 'vettutor-piloto'

// ─── Timeout da pré-reserva (em milissegundos) ───────────────────
const RESERVATION_TIMEOUT_MS = 60 * 1000 // 60 segundos

// ─── Helpers de envio WhatsApp ───────────────────────────────────

async function sendText(phone: string, text: string): Promise<void> {
  try {
    const res = await fetch(`${EVOLUTION_URL}/message/sendText/${INSTANCE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: API_KEY },
      body: JSON.stringify({ number: phone, text }),
    })
    if (!res.ok) {
      const body = await res.text()
      logger.warn(`[WhatsApp] Falha ao enviar para ${phone}: ${body}`)
    }
  } catch (err) {
    logger.error('[WhatsApp] Erro de rede ao enviar mensagem:', err)
  }
}

// ─── Formatação das opções de slot ───────────────────────────────

function formatSlotsMessage(slots: SlotDisponivel[], retorno: { animalName: string; type: string }): string {
  const opcoes = slots
    .map((s, i) => `*[${i + 1}]* ${s.label}`)
    .join('\n')

  return (
    `✅ Ótimo! Vou verificar os horários disponíveis para o retorno de *${retorno.animalName}*.\n\n` +
    `📅 Temos as seguintes opções para *${retorno.type}*:\n\n` +
    `${opcoes}\n\n` +
    `Responda com o *número* da opção desejada (ex: *1*, *2* ou *3*).`
  )
}

// ─── Processador principal de mensagens recebidas ────────────────

/**
 * Payload normalizado que chega do webhook da Evolution API.
 * Suporta tanto mensagens de texto quanto cliques em botão.
 */
export interface IncomingMessage {
  phone: string   // Número remetente (formato 55...)
  text: string    // Conteúdo da mensagem ou valor do botão
  type: 'text' | 'button' | 'interactive'
}

/**
 * Ponto de entrada principal: chamado pelo controller do webhook.
 * Localiza a sessão ativa e roteia para o handler correto.
 */
export async function processIncomingMessage(
  clinicId: string,
  msg: IncomingMessage,
): Promise<void> {
  // Normaliza a resposta: remove espaços, caixa baixa
  const answer = msg.text.trim().toLowerCase()

  // Verifica se há sessão ativa para este número nesta clínica
  const session = await prisma.chatSession.findFirst({
    where: {
      phone: msg.phone,
      clinicId,
      currentState: { notIn: ['COMPLETED', 'CANCELLED'] },
      paused: false,
    },
    include: { retorno: true },
    orderBy: { createdAt: 'desc' },
  })

  if (!session) {
    // Nenhuma sessão ativa: ignora (ou futuramente pode abrir novo atendimento)
    logger.info(`[WhatsApp] Mensagem de ${msg.phone} sem sessão ativa. Ignorando.`)
    return
  }

  // Sessão em pré-reserva: verifica timeout antes de processar
  if (session.currentState === 'RESERVING' && session.reservedAt) {
    const elapsed = Date.now() - session.reservedAt.getTime()
    if (elapsed > RESERVATION_TIMEOUT_MS) {
      await handleTimeout(session, clinicId)
      return
    }
  }

  // Roteia para o handler do estado atual
  switch (session.currentState) {
    case 'AWAITING_CONFIRMATION':
      await handleAwaitingConfirmation(session, answer, clinicId)
      break
    case 'AWAITING_SLOT':
      await handleAwaitingSlot(session, answer, clinicId)
      break
    case 'RESERVING':
      await handleReserving(session, answer, clinicId)
      break
    default:
      logger.warn(`[WhatsApp] Estado desconhecido: ${session.currentState}`)
  }
}

// ─── Handlers por Estado ─────────────────────────────────────────

/** Estado: AWAITING_CONFIRMATION → tutor respondeu SIM ou NÃO */
async function handleAwaitingConfirmation(
  session: any,
  answer: string,
  _clinicId: string,
): Promise<void> {
  const confirmWords = ['sim', 's', 'confirmar', 'confirmo', 'yes', 'quero', '1']
  const cancelWords  = ['nao', 'não', 'n', 'desistir', 'cancelar', 'no', 'cancel', '2']

  if (cancelWords.some(w => answer.includes(w))) {
    // Tutor desistiu
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { currentState: 'CANCELLED' },
    })
    await prisma.retorno.update({
      where: { id: session.retornoId },
      data: { status: 'CANCELLED' },
    })
    await sendText(
      session.phone,
      `Tudo bem! Entendemos. 🐾\n\nSe precisar agendar o retorno de *${session.retorno.animalName}* futuramente, estamos à disposição. Até logo!`,
    )
    logger.info(`[WhatsApp] Sessão ${session.id}: tutor desistiu.`)
    return
  }

  if (confirmWords.some(w => answer.includes(w))) {
    // Tutor confirmou interesse → busca slots
    logger.info(`[WhatsApp] Sessão ${session.id}: tutor confirmou. Buscando slots...`)

    await prisma.retorno.update({
      where: { id: session.retornoId },
      data: { status: 'SENT' }, // já está SENT, mas garante
    })

    const slots = await getSlotsMock(
      session.retorno.codUnidOper ?? 1,
      session.retorno.type,
    )

    await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        currentState: 'AWAITING_SLOT',
        slotsData: slots as any,
      },
    })

    await sendText(session.phone, formatSlotsMessage(slots, session.retorno))
    return
  }

  // Resposta não reconhecida
  await sendText(
    session.phone,
    `Desculpe, não entendi sua resposta. 😅\n\nPor favor, responda *SIM* para confirmar o retorno de *${session.retorno.animalName}* ou *NÃO* para cancelar.`,
  )
}

/** Estado: AWAITING_SLOT → tutor digitou o número da opção */
async function handleAwaitingSlot(
  session: any,
  answer: string,
  _clinicId: string,
): Promise<void> {
  const slots: SlotDisponivel[] = (session.slotsData as SlotDisponivel[]) ?? []

  // Aceita "1", "2", "3" ou "slot_1" etc.
  const indexStr = answer.replace(/\D/g, '')
  const index = parseInt(indexStr, 10) - 1

  if (isNaN(index) || index < 0 || index >= slots.length) {
    const opcoes = slots.map((_, i) => `*${i + 1}*`).join(', ')
    await sendText(
      session.phone,
      `Opção inválida. Por favor, escolha entre ${opcoes}.`,
    )
    return
  }

  const chosen = slots[index]
  logger.info(`[WhatsApp] Sessão ${session.id}: slot escolhido: ${chosen.label}`)

  // Solicita pré-reserva ao Vertis (mock)
  const reserva = await reservarSlotMock(chosen.id, session.retorno.codUnidOper ?? 1)

  if (!reserva.success) {
    await sendText(
      session.phone,
      `Poxa, esse horário acabou de ser ocupado! 😕\nVou buscar novas opções, aguarde um momento...`,
    )
    // Re-busca slots
    const newSlots = await getSlotsMock(session.retorno.codUnidOper ?? 1, session.retorno.type)
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { slotsData: newSlots as any },
    })
    await sendText(session.phone, formatSlotsMessage(newSlots, session.retorno))
    return
  }

  // Pré-reserva efetuada: avança para RESERVING
  await prisma.chatSession.update({
    where: { id: session.id },
    data: {
      currentState: 'RESERVING',
      selectedSlot: { ...chosen, reservationId: reserva.reservationId } as any,
      reservedAt: new Date(),
    },
  })

  await sendText(
    session.phone,
    `🔒 *Horário pré-reservado!*\n\n` +
    `*${chosen.label}* para o retorno de *${session.retorno.animalName}* (${session.retorno.type}).\n\n` +
    `⏳ Você tem *60 segundos* para confirmar.\n\n` +
    `Confirma? Responda *SIM* para finalizar o agendamento.`,
  )
}

/** Estado: RESERVING → confirmação final ou timeout */
async function handleReserving(
  session: any,
  answer: string,
  _clinicId: string,
): Promise<void> {
  const confirmWords = ['sim', 's', 'confirmar', 'confirmo', 'yes', 'ok', '1']

  const selectedSlot = session.selectedSlot as (SlotDisponivel & { reservationId: string })

  if (confirmWords.some(w => answer.includes(w))) {
    // Confirma agendamento no Vertis
    const resultado = await confirmarSlotMock(selectedSlot.reservationId)

    if (!resultado.success) {
      await sendText(
        session.phone,
        `Houve um problema ao confirmar o agendamento. Nossa equipe entrará em contato! 🙏`,
      )
      return
    }

    // Sucesso total!
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { currentState: 'COMPLETED' },
    })
    await prisma.retorno.update({
      where: { id: session.retornoId },
      data: {
        status: 'ACKNOWLEDGED',
        acknowledgedAt: new Date(),
      },
    })

    await sendText(
      session.phone,
      `✅ *Agendamento Confirmado!* 🎉\n\n` +
      `*${session.retorno.animalName}* está agendado para:\n` +
      `📅 *${selectedSlot.label}*\n` +
      `💉 *Procedimento:* ${session.retorno.type}\n\n` +
      `Aguardamos vocês! Qualquer dúvida, é só chamar. 🐾❤️`,
    )
    logger.info(`[WhatsApp] Sessão ${session.id}: agendamento CONFIRMADO com sucesso!`)
    return
  }

  // Resposta não entendida na fase de confirmação final
  await sendText(
    session.phone,
    `Responda *SIM* para confirmar o agendamento de *${selectedSlot.label}* ou aguarde expirar para escolher outro horário.`,
  )
}

/** Timeout: slot expirou sem confirmação final */
async function handleTimeout(session: any, _clinicId: string): Promise<void> {
  logger.info(`[WhatsApp] Sessão ${session.id}: timeout de pré-reserva.`)

  const selectedSlot = session.selectedSlot as (SlotDisponivel & { reservationId: string })

  // Libera o slot no Vertis
  if (selectedSlot?.reservationId) {
    await cancelarReservaMock(selectedSlot.reservationId)
  }

  // Re-busca slots e volta ao estado AWAITING_SLOT
  const newSlots = await getSlotsMock(session.retorno.codUnidOper ?? 1, session.retorno.type)

  await prisma.chatSession.update({
    where: { id: session.id },
    data: {
      currentState: 'AWAITING_SLOT',
      slotsData: newSlots as any,
      selectedSlot: undefined,
      reservedAt: null,
    },
  })

  await sendText(
    session.phone,
    `⏰ *Tempo esgotado!* O horário pré-reservado foi liberado.\n\n` +
    `Sem problemas! Aqui estão novas opções disponíveis:\n\n` +
    formatSlotsMessage(newSlots, session.retorno),
  )
}

// ─── Funções Auxiliares Públicas ─────────────────────────────────

/**
 * Inicia uma nova sessão de chatbot para um retorno específico.
 * Chamado pelo controller de disparo de lembretes após envio da mensagem.
 */
export async function iniciarSessaoChatbot(
  retornoId: string,
  clinicId: string,
  phone: string,
): Promise<void> {
  // Encerra qualquer sessão anterior para esse retorno
  await prisma.chatSession.updateMany({
    where: {
      retornoId,
      currentState: { notIn: ['COMPLETED', 'CANCELLED'] },
    },
    data: { currentState: 'CANCELLED' },
  })

  await prisma.chatSession.create({
    data: {
      retornoId,
      clinicId,
      phone,
      currentState: 'AWAITING_CONFIRMATION',
    },
  })

  logger.info(`[WhatsApp] Sessão de chatbot iniciada para retorno ${retornoId} (${phone})`)
}

/**
 * Pausa/retoma o chatbot para uma sessão (controle manual da recepcionista).
 */
export async function togglePauseSessao(
  sessionId: string,
  pause: boolean,
): Promise<void> {
  await prisma.chatSession.update({
    where: { id: sessionId },
    data: { paused: pause },
  })
  logger.info(`[WhatsApp] Sessão ${sessionId} ${pause ? 'PAUSADA' : 'RETOMADA'} pela recepcionista.`)
}

/**
 * Lista todas as sessões ativas de uma clínica (para o Dashboard).
 */
export async function listarSessoesAtivas(clinicId: string) {
  return prisma.chatSession.findMany({
    where: {
      clinicId,
      currentState: { notIn: ['COMPLETED', 'CANCELLED'] },
    },
    include: {
      retorno: {
        select: {
          ownerName: true,
          animalName: true,
          type: true,
          dueAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })
}
