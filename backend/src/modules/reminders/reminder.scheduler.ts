import { ReminderService } from './reminder.service';
import logger from '../../utils/logger';

const reminderService = new ReminderService();

export class ReminderScheduler {
  private static intervalId: NodeJS.Timeout | null = null;
  private static isRunning = false;

  /**
   * Inicializa o scheduler de segundo plano para processar lembretes
   * @param intervalMs Intervalo de verificação em milissegundos (padrão: 1 minuto)
   */
  public static start(intervalMs: number = 60000): void {
    if (this.intervalId) {
      logger.warn('[ReminderScheduler] O agendador de lembretes já está em execução.');
      return;
    }

    logger.info(`[ReminderScheduler] Inicializando agendador de lembretes em background (Ciclo: ${intervalMs / 1000}s)`);

    // Roda a primeira execução imediatamente com delay curto
    setTimeout(() => this.runTick(), 5000);

    // Configura o loop infinito controlado
    this.intervalId = setInterval(() => this.runTick(), intervalMs);
  }

  /**
   * Finaliza o agendador de segundo plano de forma graciosa
   */
  public static stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('[ReminderScheduler] Agendador de lembretes interrompido com sucesso.');
    }
  }

  /**
   * Executa uma passada (tick) do scheduler varrendo lembretes vencidos e expirados
   */
  private static async runTick(): Promise<void> {
    if (this.isRunning) {
      logger.warn('[ReminderScheduler] O tick anterior ainda está em execução. Pulando este ciclo para evitar concorrência.');
      return;
    }

    this.isRunning = true;
    logger.info('[ReminderScheduler] Iniciando processamento preventivo do ciclo...');

    try {
      // 1. Processa e envia lembretes pendentes
      const sentCount = await reminderService.processPendingReminders();
      if (sentCount > 0) {
        logger.info(`[ReminderScheduler] Ciclo concluído. ${sentCount} lembretes pendentes foram processados.`);
      }

      // 2. Processa a expiração automática de lembretes antigos sem resposta
      const expiredCount = await reminderService.processExpiredReminders();
      if (expiredCount > 0) {
        logger.info(`[ReminderScheduler] Ciclo concluído. ${expiredCount} lembretes antigos foram expirados.`);
      }
    } catch (error) {
      logger.error('[ReminderScheduler] Erro crítico ao executar ciclo do agendador:', { error });
    } finally {
      this.isRunning = false;
    }
  }
}
