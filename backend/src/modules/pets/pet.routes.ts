import { Router } from 'express';
import { PetController } from './pet.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';
import { validate } from '../../middleware/validation';
import { createPetSchema, updatePetSchema, listPetsQuerySchema } from './pet.schema';

const petRoutes = Router();
const controller = new PetController();

// Todas as rotas de Pets são protegidas
petRoutes.use(auth);
petRoutes.use(tenantContext);

petRoutes.post('/', validate({ body: createPetSchema }), controller.create);
petRoutes.get('/', validate({ query: listPetsQuerySchema }), controller.list);
petRoutes.get('/:id', controller.getById);
petRoutes.put('/:id', validate({ body: updatePetSchema }), controller.update);
petRoutes.delete('/:id', controller.delete);

export default petRoutes;
