import express from 'express';
import helmet from 'helmet';
import { jobsRouter } from './presentation/routes/jobs.routes.js';

export const app = express();

app.use(helmet());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'alerta-temprana-escolar' });
});

app.use('/api/jobs', jobsRouter);