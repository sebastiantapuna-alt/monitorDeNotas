import { randomBytes } from 'node:crypto';
import session from 'express-session';
import type { NextFunction, Request, Response } from 'express';
import { getUserById, type DemoUser } from '../demo-store.js';
import { databaseConfigured, getUserById as getPersistentUserById } from '../../infrastructure/database/PostgresStore.js';

const isProduction = process.env.NODE_ENV === 'production';
const configuredSecret = process.env.SESSION_SECRET;
if (isProduction && (!configuredSecret || configuredSecret.length < 32)) {
  throw new Error('SESSION_SECRET debe estar configurado con al menos 32 caracteres en producción.');
}

const sessionSecret = configuredSecret && configuredSecret.length >= 32
  ? configuredSecret
  : randomBytes(32).toString('hex');

class DisabledSessionStore extends session.Store {
  get(_id: string, callback: (error: Error | null, storedSession?: session.SessionData | null) => void): void {
    callback(null, null);
  }

  set(_id: string, _storedSession: session.SessionData, callback?: (error?: Error) => void): void {
    callback?.(new Error('Configura un almacén persistente de sesiones antes de habilitarlas en producción.'));
  }

  destroy(_id: string, callback?: (error?: Error) => void): void {
    callback?.();
  }
}

export const sessionMiddleware = session({
  name: 'monitor.sid',
  secret: sessionSecret,
  store: isProduction ? new DisabledSessionStore() : undefined,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProduction,
    maxAge: 30 * 60 * 1000,
    path: '/',
  },
});

declare module 'express-serve-static-core' {
  interface Request {
    user?: DemoUser;
  }
}

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    csrfToken?: string;
    reviewEvents?: Array<{
      studentId: string;
      reason: string;
      status: 'enviado' | 'fallido' | 'omitido' | 'sin_contacto';
      detail: string;
    }>;
    reviewSummary?: {
      enviados: number;
      fallidos: number;
      omitidos: number;
      sinContacto: number;
      invalidRows: number;
    };
  }
}

export async function loadSessionUser(request: Request, _response: Response, next: NextFunction): Promise<void> {
  if (request.session.userId) {
    request.user = databaseConfigured
      ? await getPersistentUserById(request.session.userId)
      : getUserById(request.session.userId);
  }
  next();
}
