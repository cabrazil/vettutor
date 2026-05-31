import { Router, Request } from 'express'
import multer, { FileFilterCallback } from 'multer'
import path from 'path'
import { auth } from '../../middleware/auth'
import { tenantContext } from '../../middleware/tenantContext'
import { 
  importRetornos, 
  getRetornos,
  getUnidades,
  getStats, 
  postDisparar,
  getRetornoPublic,
  confirmarRetornoPublic
} from './retorno.controller'

const router = Router()

// Configuração do multer para upload de CSV (suporta o arquivo grande do Vertis)
const upload = multer({
  dest: path.join(process.cwd(), 'uploads', 'retornos'),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true)
    } else {
      cb(new Error('Apenas arquivos CSV são permitidos'))
    }
  },
})

// ─── Rotas Públicas (Sem necessidade de autenticação JWT/Tenant) ───
// GET /api/retornos/public/:token — Detalhes públicos do retorno para o tutor
router.get('/public/:token', getRetornoPublic)

// POST /api/retornos/public/:token/confirmar — Tutor confirma o retorno
router.post('/public/:token/confirmar', confirmarRetornoPublic)


// ─── Rotas Privadas (Requerem autenticação de clínica) ──────────────
router.use(auth)
router.use(tenantContext)

// GET /api/retornos/stats — Estatísticas para o Dashboard
router.get('/stats', getStats)

// GET /api/retornos/unidades — Filiais/Unidades operacionais da clínica
router.get('/unidades', getUnidades)

// GET /api/retornos — Listagem com paginação e filtros
router.get('/', getRetornos)

// POST /api/retornos/import — Upload e importação do CSV do Vertis
router.post('/import', upload.single('file'), importRetornos)

// POST /api/retornos/disparar — Disparar mensagens via Evolution API
router.post('/disparar', postDisparar)

export default router
