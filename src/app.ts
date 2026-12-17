import { resolve } from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { adminRouter } from './presentation/routes/admin.routes.js';
import { authRouter } from './presentation/routes/auth.routes.js';
import { dashboardRouter } from './presentation/routes/dashboard.routes.js';
import { loadSessionUser, sessionMiddleware } from './presentation/middlewares/session.middleware.js';
import { jobsRouter } from './presentation/routes/jobs.routes.js';
import { databaseConfigured, pool } from './infrastructure/database/PostgresStore.js';

export const app = express();

if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.static(resolve(process.cwd(), 'public')));
app.use(sessionMiddleware);
app.use(loadSessionUser);
app.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
app.set('view engine', 'ejs');
app.set('views', resolve(process.cwd(), 'src/presentation/views'));

app.get('/health', async (_req, res) => {
  if (databaseConfigured && pool) {
    try {
      await pool.query('SELECT 1');
    } catch {
      res.status(503).json({ status: 'error', service: 'alerta-temprana-escolar', db: 'disconnected' });
      return;
    }
  }
  res.status(200).json({ status: 'ok', service: 'alerta-temprana-escolar' });
});

app.use(authRouter);
app.use(adminRouter);
app.use('/', dashboardRouter);
app.use('/api/jobs', jobsRouter);
