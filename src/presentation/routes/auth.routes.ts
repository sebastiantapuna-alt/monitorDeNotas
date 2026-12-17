import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { loginSchema, validateBody } from '../middlewares/validate.middleware.js';

export const authRouter = Router();
const authController = new AuthController();

authRouter.get('/login', (request, response) => authController.showLoginRoot(request, response));
authRouter.get('/login/docente', (request, response) => authController.showDocenteLogin(request, response));
authRouter.get('/login/administrativo', (request, response) => authController.showAdministrativoLogin(request, response));
authRouter.post('/login', requireCsrf, validateBody(loginSchema), (request, response) => authController.login(request, response));
authRouter.post('/logout', requireCsrf, (request, response, next) => authController.logout(request, response, next));
