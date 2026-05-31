import { Router } from 'express';
import { TutorController } from './tutor.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';
import { validate } from '../../middleware/validation';
import { createTutorSchema, updateTutorSchema, listTutorsQuerySchema } from './tutor.schema';

const tutorRoutes = Router();
const controller = new TutorController();

// Todas as rotas de Tutores são protegidas
tutorRoutes.use(auth);
tutorRoutes.use(tenantContext);

tutorRoutes.post('/', validate({ body: createTutorSchema }), controller.create);
tutorRoutes.get('/', validate({ query: listTutorsQuerySchema }), controller.list);
tutorRoutes.get('/:id', controller.getById);
tutorRoutes.put('/:id', validate({ body: updateTutorSchema }), controller.update);
tutorRoutes.delete('/:id', controller.delete);

export default tutorRoutes;
