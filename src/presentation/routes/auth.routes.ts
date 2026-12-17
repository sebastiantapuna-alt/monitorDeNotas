import { randomBytes } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { DEMO_ACCOUNTS_ENABLED, DEMO_CREDENTIALS, findUserByEmail, getPublicUser, verifyPassword, type UserRole } from '../demo-store.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { compare } from 'bcryptjs';
import { databaseConfigured, findUserByEmail as findPersistentUser } from '../../infrastructure/database/PostgresStore.js';

interface LoginAttempt {
  count: number;
  startedAt: number;
}

const attemptWindowMs = 15 * 60 * 1000;
const maximumAttempts = 5;
const maximumTrackedAttempts = 5000;
const attempts = new Map<string, LoginAttempt>();
const loginSchema = z.object({
  csrfToken: z.string().regex(/^[a-f0-9]{64}$/),
  role: z.enum(['docente', 'administrativo']),
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
}).strict();
export const authRouter = Router();

function loginKey(request: Request): string {
  return request.ip ?? request.socket.remoteAddress ?? 'unknown';
}

function getActiveAttempt(key: string): LoginAttempt | undefined {
  const now = Date.now();
  for (const [attemptKey, attempt] of attempts) {
    if (now - attempt.startedAt >= attemptWindowMs) attempts.delete(attemptKey);
  }
  return attempts.get(key);
}

function recordFailure(key: string, attempt?: LoginAttempt): void {
  if (!attempt && attempts.size >= maximumTrackedAttempts) return;
  const currentAttempt = attempt ?? { count: 0, startedAt: Date.now() };
  currentAttempt.count += 1;
  attempts.set(key, currentAttempt);
}

function renderLogin(request: Request, response: Response, role: UserRole, error?: string): void {
  if (DEMO_ACCOUNTS_ENABLED) request.session.csrfToken ??= randomBytes(32).toString('hex');
  response.setHeader('Cache-Control', 'no-store');
  response.render('login', {
    role,
    csrfToken: request.session.csrfToken ?? '',
    error,
    demoAccountsEnabled: DEMO_ACCOUNTS_ENABLED,
    demoCredentials: DEMO_CREDENTIALS,
  });
}

function redirectForRole(role: UserRole): string {
  return role === 'administrativo' ? '/admin' : '/';
}

authRouter.get('/login', (_request, response) => response.redirect('/login/docente'));
authRouter.get('/login/docente', (request, response) => {
  if (request.user) {
    response.redirect(redirectForRole(request.user.role));
    return;
  }
  renderLogin(request, response, 'docente', request.query.error === 'invalid' ? 'Correo o contraseña incorrectos.' : undefined);
});
authRouter.get('/login/administrativo', (request, response) => {
  if (request.user) {
    response.redirect(redirectForRole(request.user.role));
    return;
  }
  renderLogin(request, response, 'administrativo', request.query.error === 'invalid' ? 'Correo o contraseña incorrectos.' : undefined);
});

authRouter.post('/login', requireCsrf, async (request, response) => {
  const key = loginKey(request);
  const activeAttempt = getActiveAttempt(key);
  const parsedLogin = loginSchema.safeParse(request.body);
  const roleForError = request.body?.role === 'administrativo' ? 'administrativo' : 'docente';

  if (!activeAttempt && attempts.size >= maximumTrackedAttempts) {
    response.status(429).send('El servicio de autenticación está ocupado. Intenta nuevamente más tarde.');
    return;
  }

  if (activeAttempt && activeAttempt.count >= maximumAttempts) {
    response.setHeader('Retry-After', String(Math.ceil((attemptWindowMs - (Date.now() - activeAttempt.startedAt)) / 1000)));
    request.session.csrfToken ??= randomBytes(32).toString('hex');
    response.status(429).render('login', {
      role: roleForError,
      csrfToken: request.session.csrfToken,
      error: 'Demasiados intentos. Espera 15 minutos antes de volver a intentar.',
      demoAccountsEnabled: DEMO_ACCOUNTS_ENABLED,
      demoCredentials: DEMO_CREDENTIALS,
    });
    return;
  }

  if (!parsedLogin.success) {
    recordFailure(key, activeAttempt);
    response.redirect('/login/docente?error=invalid');
    return;
  }

  const { role, email, password } = parsedLogin.data;
  const normalizedEmail = email.toLocaleLowerCase('en-US');
  const persistentUser = databaseConfigured ? await findPersistentUser(normalizedEmail) : undefined;
  const demoUser = !databaseConfigured && DEMO_ACCOUNTS_ENABLED ? findUserByEmail(normalizedEmail) : undefined;
  const user = persistentUser ?? demoUser;
  const passwordMatches = persistentUser
    ? await compare(password, persistentUser.passwordHash)
    : await verifyPassword(demoUser, password);

  if (!user || user.role !== role || !passwordMatches) {
    recordFailure(key, activeAttempt);
    response.redirect(`/login/${role}?error=invalid`);
    return;
  }

  attempts.delete(key);
  await new Promise<void>((resolve, reject) => {
    request.session.regenerate((error) => error ? reject(error) : resolve());
  });
  request.session.userId = user.id;
  request.session.csrfToken = randomBytes(32).toString('hex');
  await new Promise<void>((resolve, reject) => {
    request.session.save((error) => error ? reject(error) : resolve());
  });
  request.user = persistentUser ?? getPublicUser(demoUser!);
  response.redirect(redirectForRole(user.role));
});

authRouter.post('/logout', requireCsrf, (request, response, next) => {
  request.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }
    response.clearCookie('monitor.sid', {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    response.redirect('/login');
  });
});
