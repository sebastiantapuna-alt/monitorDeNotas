import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export function requireCsrf(request: Request, response: Response, next: NextFunction): void {
  const submittedToken = request.body?.csrfToken;
  const expectedToken = request.session.csrfToken;

  if (typeof submittedToken !== 'string' || typeof expectedToken !== 'string') {
    response.status(403).render('forbidden', { title: 'Solicitud no válida' });
    return;
  }

  const submitted = Buffer.from(submittedToken);
  const expected = Buffer.from(expectedToken);
  if (submitted.length !== expected.length || !timingSafeEqual(submitted, expected)) {
    response.status(403).render('forbidden', { title: 'Solicitud no válida' });
    return;
  }

  next();
}
