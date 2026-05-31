import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler';
import { audit } from './middleware/audit';
import { ApiResponse } from './shared/types';
import prisma from './shared/prisma';
import logger from './utils/logger';
import authRoutes from './modules/auth/auth.routes';
import clinicRoutes from './modules/clinics/clinic.routes';
import tutorRoutes from './modules/tutors/tutor.routes';
import petRoutes from './modules/pets/pet.routes';
import procedureRoutes from './modules/procedures/procedure.routes';
import reminderRoutes from './modules/reminders/reminder.routes';
import importRoutes from './modules/imports/import.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import retornoRoutes from './modules/retornos/retorno.routes';
import whatsappRoutes from './modules/whatsapp/whatsapp.routes';

const app = express();

// ============================================
// Middleware Global
// ============================================

// Segurança
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://vettutor.com.br'] // Ajustar para domínio real
    : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
}));

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Auditoria
app.use(audit);

// ============================================
// Rotas
// ============================================

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    // Verifica conexão com o banco
    await prisma.$queryRaw`SELECT 1`;

    const response: ApiResponse = {
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV,
        version: '1.0.0',
        database: 'connected',
      },
    };
    res.json(response);
  } catch (error) {
    logger.error('Health check failed', { error });
    const response: ApiResponse = {
      success: false,
      data: {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
      },
    };
    res.status(503).json(response);
  }
});

// Rota raiz
app.get('/', (_req, res) => {
  const response: ApiResponse = {
    success: true,
    data: {
      name: 'Vettutor API',
      version: '1.0.0',
      description: 'Plataforma SaaS Multi-Tenant para Clínicas Veterinárias',
    },
  };
  res.json(response);
});

// ============================================
// Rotas dos Módulos
// ============================================

app.use('/api/auth', authRoutes);

app.use('/api/clinics', clinicRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/pets', petRoutes);
app.use('/api/procedures', procedureRoutes);

app.use('/api/reminders', reminderRoutes);

app.use('/api/imports', importRoutes);

app.use('/api/retornos', retornoRoutes);

app.use('/api/whatsapp', whatsappRoutes);

app.use('/api/dashboard', dashboardRoutes);

// TODO: app.use('/api/users', userRoutes);

// ============================================
// 404 Handler
// ============================================
app.use((_req, res) => {
  const response: ApiResponse = {
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Rota não encontrada',
    },
  };
  res.status(404).json(response);
});

// ============================================
// Error Handler (deve ser o último middleware)
// ============================================
app.use(errorHandler);

export default app;
