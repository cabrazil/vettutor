import { Router } from 'express';
import { ClinicController } from './clinic.controller';
import { auth } from '../../middleware/auth';
import { tenantContext } from '../../middleware/tenantContext';
import { validate } from '../../middleware/validation';
import { updateClinicSchema } from './clinic.schema';

const clinicRoutes = Router();
const controller = new ClinicController();

// Aplica autenticação JWT e contexto de tenant em todas as rotas de clínica
clinicRoutes.use(auth);
clinicRoutes.use(tenantContext);

clinicRoutes.get('/me', controller.getProfile);
clinicRoutes.put('/me', validate({ body: updateClinicSchema }), controller.updateProfile);

export default clinicRoutes;
