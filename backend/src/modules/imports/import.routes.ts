import { Router } from 'express';
import { ImportController } from './import.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';
import { validate } from '../../middleware/validation';
import { importRequestSchema } from './import.schema';

const importRoutes = Router();
const controller = new ImportController();

// Todas as rotas de importação exigem autenticação e escopo de tenant da clínica
importRoutes.use(auth);
importRoutes.use(tenantContext);

importRoutes.post('/csv', validate({ body: importRequestSchema }), controller.importCsv);

export default importRoutes;
