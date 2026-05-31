import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validate } from '../../middleware/validation';
import { signupSchema, loginSchema } from './auth.schema';

const authRoutes = Router();
const controller = new AuthController();

// Registro de novas clínicas (Sign Up)
authRoutes.post('/signup', validate({ body: signupSchema }), controller.signup);

// Login de usuários (Login)
authRoutes.post('/login', validate({ body: loginSchema }), controller.login);

export default authRoutes;
