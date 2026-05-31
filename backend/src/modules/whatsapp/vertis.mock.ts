/**
 * vertis.mock.ts
 * ─────────────────────────────────────────────────────────
 * Simulação das APIs do Vertis para validação do fluxo
 * conversacional sem depender dos endpoints reais.
 *
 * Ativado quando USE_MOCK_VERTIS=true no arquivo .env
 * ─────────────────────────────────────────────────────────
 */

export interface SlotDisponivel {
  id: string        // Identificador único do slot (ex: "slot_1")
  label: string     // Texto exibido ao tutor (ex: "Qui 05/06 - Manhã")
  date: string      // Data ISO (ex: "2026-06-05")
  period: 'MANHA' | 'TARDE' | 'INTEGRAL'
}

export interface ReservaResponse {
  success: boolean
  reservationId: string
  expiresIn: number // Segundos até expirar (sempre 60 no mock)
}

/**
 * Simula GET /agendas/disponiveis
 * Retorna 3 slots fictícios com datas reais (próximos dias úteis)
 */
export async function getSlotsMock(
  _codUnidOper: number,
  _tipo: string,
): Promise<SlotDisponivel[]> {
  // Gera 3 próximos dias úteis a partir de hoje
  const slots: SlotDisponivel[] = []
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const periods: Array<{ period: SlotDisponivel['period']; label: string }> = [
    { period: 'MANHA', label: 'Manhã' },
    { period: 'TARDE', label: 'Tarde' },
    { period: 'MANHA', label: 'Manhã' },
  ]

  let count = 0
  const date = new Date()
  date.setDate(date.getDate() + 1) // começa amanhã

  while (slots.length < 3) {
    const dow = date.getDay()
    if (dow !== 0 && dow !== 6) { // pula fim de semana
      const { period, label } = periods[count]
      slots.push({
        id: `slot_${count + 1}`,
        label: `${days[dow]} ${String(date.getDate()).padStart(2, '0')}/${months[date.getMonth()]} - ${label}`,
        date: date.toISOString().split('T')[0],
        period,
      })
      count++
    }
    date.setDate(date.getDate() + 1)
  }

  // Simula latência de rede (100ms)
  await new Promise(r => setTimeout(r, 100))
  return slots
}

/**
 * Simula POST /agendas/reservar
 * Sempre retorna sucesso com ID de reserva fictício
 */
export async function reservarSlotMock(
  slotId: string,
  _codUnidOper: number,
): Promise<ReservaResponse> {
  await new Promise(r => setTimeout(r, 100))
  return {
    success: true,
    reservationId: `MOCK-RES-${slotId}-${Date.now()}`,
    expiresIn: 60,
  }
}

/**
 * Simula POST /agendas/confirmar
 * Sempre retorna sucesso
 */
export async function confirmarSlotMock(
  _reservationId: string,
): Promise<{ success: boolean; appointmentId: string }> {
  await new Promise(r => setTimeout(r, 100))
  return {
    success: true,
    appointmentId: `MOCK-APT-${Date.now()}`,
  }
}

/**
 * Simula POST /agendas/cancelar-reserva
 * Libera o slot fictício
 */
export async function cancelarReservaMock(
  _reservationId: string,
): Promise<{ success: boolean }> {
  await new Promise(r => setTimeout(r, 100))
  return { success: true }
}
