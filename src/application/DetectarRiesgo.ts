import type { Estudiante } from '../domain/Estudiante.js';
import type { ReglaDeRiesgo, ResultadoRiesgo } from '../domain/ReglaDeRiesgo.js';

export class DetectarRiesgo {
  constructor(private readonly regla: ReglaDeRiesgo) {}

  ejecutar(estudiante: Estudiante): ResultadoRiesgo {
    return this.regla.evaluar(estudiante);
  }
}