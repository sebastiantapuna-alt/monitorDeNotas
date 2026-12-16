import { Estudiante } from './Estudiante.js';

export type MotivoRiesgo = 'bajo_rendimiento' | 'baja_asistencia';

export interface UmbralesRiesgo {
  notaMinima: number;
  asistenciaMinima: number;
}

export interface ResultadoRiesgo {
  enRiesgo: boolean;
  motivos: MotivoRiesgo[];
}

export const UMBRALES_POR_DEFECTO: UmbralesRiesgo = {
  notaMinima: 51,
  asistenciaMinima: 70,
};

export class ReglaDeRiesgo {
  constructor(
    private readonly umbrales: UmbralesRiesgo = UMBRALES_POR_DEFECTO,
  ) {}

  evaluar(estudiante: Estudiante): ResultadoRiesgo {
    const motivos: MotivoRiesgo[] = [];

    if (
      estudiante.notaPromedio !== null &&
      estudiante.notaPromedio < this.umbrales.notaMinima
    ) {
      motivos.push('bajo_rendimiento');
    }

    if (
      estudiante.asistenciaPorcentaje !== null &&
      estudiante.asistenciaPorcentaje < this.umbrales.asistenciaMinima
    ) {
      motivos.push('baja_asistencia');
    }

    return { enRiesgo: motivos.length > 0, motivos };
  }
}