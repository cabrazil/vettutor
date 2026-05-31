import { Router } from 'express';
import { ReminderController } from './reminder.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';
import { validate } from '../../middleware/validation';
import { listRemindersQuerySchema, updateReminderStatusSchema } from './reminder.schema';

const reminderRoutes = Router();
const controller = new ReminderController();

// Todas as rotas de lembretes exigem autenticação e isolamento de clínica
reminderRoutes.use(auth);
reminderRoutes.use(tenantContext);

// Rotas de Gestão de Lembretes
reminderRoutes.get('/', validate({ query: listRemindersQuerySchema }), controller.list);
reminderRoutes.get('/:id', controller.getById);
reminderRoutes.post('/:id/status', validate({ body: updateReminderStatusSchema }), controller.updateStatus);

// Rota administrativa/operacional para forçar a varredura e envio manual (útil para testes imediatos)
reminderRoutes.post('/trigger', controller.triggerWorker);

export default reminderRoutes;
