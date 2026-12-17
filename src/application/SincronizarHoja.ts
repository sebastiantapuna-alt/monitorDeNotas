import type { Estudiante } from '../domain/Estudiante.js';
import { ReglaDeRiesgo } from '../domain/ReglaDeRiesgo.js';
import type { MotivoRiesgo } from '../domain/ReglaDeRiesgo.js';
import type { FilaInvalida, LectorHojaPort } from './ports/LectorHojaPort.js';

export interface EstudianteEnRiesgo {
  estudiante: Estudiante;
  motivos: MotivoRiesgo[];
}

export interface ResultadoSincronizacion {
  estudiantes: Estudiante[];
  enRiesgo: EstudianteEnRiesgo[];
  filasInvalidas: FilaInvalida[];
}

export class SincronizarHoja {
  constructor(
    private readonly lector: LectorHojaPort,
    private readonly regla: ReglaDeRiesgo,
  ) {}

  async ejecutar(curso?: string): Promise<ResultadoSincronizacion> {
    const lectura = await this.lector.leer(curso);
    const { estudiantes, filasInvalidas } = lectura;

    const enRiesgo = estudiantes
      .map((estudiante) => {
        const resultado = this.regla.evaluar(estudiante);
        return resultado.enRiesgo
          ? { estudiante, motivos: resultado.motivos }
          : null;
      })
      .filter((item): item is EstudianteEnRiesgo => item !== null);

    return { estudiantes, enRiesgo, filasInvalidas };
  }
}