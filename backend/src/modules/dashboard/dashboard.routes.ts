import { Router } from 'express';
import { DashboardController } from './dashboard.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';

const dashboardRoutes = Router();
const controller = new DashboardController();

// Todas as rotas do dashboard exigem autenticação e escopo de tenant da clínica
dashboardRoutes.use(auth);
dashboardRoutes.use(tenantContext);

dashboardRoutes.get('/stats', controller.getStats);

export default dashboardRoutes;
