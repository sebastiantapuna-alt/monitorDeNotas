import type { Estudiante } from '../../domain/Estudiante.js';

export interface FilaInvalida {
  fila: number;
  mensaje: string;
  valor: string;
}

export interface LecturaHoja {
  estudiantes: Estudiante[];
  filasInvalidas: FilaInvalida[];
}

export interface LectorHojaPort {
  leer(curso?: string): Promise<LecturaHoja>;
}