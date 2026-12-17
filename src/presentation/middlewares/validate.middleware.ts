import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

export const loginSchema = z.object({
  csrfToken: z.string().regex(/^[a-f0-9]{64}$/),
  role: z.enum(['docente', 'administrativo']),
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
}).strict();

export const createTeacherSchema = z.object({
  csrfToken: z.string().regex(/^[a-f0-9]{64}$/),
  email: z.string().trim().email().max(254),
  fullName: z.string().trim().min(2).max(80),
  password: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
  courseId: z.string().min(1),
  studentIds: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)])
    .transform((value) => Array.isArray(value) ? value : [value]),
}).strict();

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.body);
    if (parsed.success) {
      response.locals.validatedBody = parsed.data as z.infer<T>;
    } else {
      response.locals.validationError = parsed.error;
    }
    next();
  };
}
