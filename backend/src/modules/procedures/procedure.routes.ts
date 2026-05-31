import { Router } from 'express';
import { ProcedureController } from './procedure.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';
import { validate } from '../../middleware/validation';
import { createProcedureSchema, createProcedureTypeSchema, listProceduresQuerySchema } from './procedure.schema';

const procedureRoutes = Router();
const controller = new ProcedureController();

// Todas as rotas de Procedimentos são protegidas
procedureRoutes.use(auth);
procedureRoutes.use(tenantContext);

// Rotas de Configuração de Tipos (ProcedureTypes)
procedureRoutes.post('/types', validate({ body: createProcedureTypeSchema }), controller.createType);
procedureRoutes.get('/types', controller.listTypes);

// Rotas de Registro de Procedimentos Realizados (Procedures)
procedureRoutes.post('/', validate({ body: createProcedureSchema }), controller.create);
procedureRoutes.get('/', validate({ query: listProceduresQuerySchema }), controller.list);
procedureRoutes.get('/:id', controller.getById);
procedureRoutes.delete('/:id', controller.delete);

export default procedureRoutes;
