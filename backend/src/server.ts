import { env } from './config/env';
import app from './app';
import prisma from './shared/prisma';
import logger from './utils/logger';
import { ReminderScheduler } from './modules/reminders/reminder.scheduler';

const PORT = parseInt(env.PORT, 10);

async function main() {
  try {
    // Verifica conexão com o banco de dados
    await prisma.$connect();
    logger.info('✅ Conectado ao banco de dados');

    // Inicia o servidor
    app.listen(PORT, () => {
      logger.info(`🐾 Vettutor API rodando na porta ${PORT}`);
      logger.info(`📍 Ambiente: ${env.NODE_ENV}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/api/health`);

      // Inicia o agendador de lembretes em background (Ciclo padrão de 1 minuto)
      ReminderScheduler.start();
    });
  } catch (error) {
    logger.error('❌ Erro ao iniciar o servidor:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Encerrando servidor...');
  ReminderScheduler.stop();
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Encerrando servidor...');
  ReminderScheduler.stop();
  await prisma.$disconnect();
  process.exit(0);
});

// Uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
  process.exit(1);
});

main();
