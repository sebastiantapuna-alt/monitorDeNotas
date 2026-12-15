import type { Estudiante } from '../../domain/Estudiante.js';

export interface LectorHojaPort {
  leer(): Promise<Estudiante[]>;
}