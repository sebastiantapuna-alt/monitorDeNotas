import type { Estudiante } from '../domain/Estudiante.js';
import { ReglaDeRiesgo } from '../domain/ReglaDeRiesgo.js';
import type { MotivoRiesgo } from '../domain/ReglaDeRiesgo.js';
import type { LectorHojaPort } from './ports/LectorHojaPort.js';

export interface EstudianteEnRiesgo {
  estudiante: Estudiante;
  motivos: MotivoRiesgo[];
}

export interface ResultadoSincronizacion {
  estudiantes: Estudiante[];
  enRiesgo: EstudianteEnRiesgo[];
}

export class SincronizarHoja {
  constructor(
    private readonly lector: LectorHojaPort,
    private readonly regla: ReglaDeRiesgo,
  ) {}

  async ejecutar(): Promise<ResultadoSincronizacion> {
    const estudiantes = await this.lector.leer();

    const enRiesgo = estudiantes
      .map((estudiante) => {
        const resultado = this.regla.evaluar(estudiante);
        return resultado.enRiesgo
          ? { estudiante, motivos: resultado.motivos }
          : null;
      })
      .filter((item): item is EstudianteEnRiesgo => item !== null);

    return { estudiantes, enRiesgo };
  }
}