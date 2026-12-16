import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../demo-store.js';

export function requireAuth(request: Request, response: Response, next: NextFunction): void {
  if (!request.user) {
    response.redirect('/login');
    return;
  }
  next();
}

export function requireRole(role: UserRole) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!request.user) {
      response.redirect('/login');
      return;
    }
    if (request.user.role !== role) {
      response.status(403).render('forbidden', { title: 'Acceso denegado' });
      return;
    }
    next();
  };
}
