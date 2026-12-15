export interface DatosEstudiante {
  id: string;
  nombre: string;
  curso: string;
  telefono?: string | null;
  notaPromedio: number | null;
  asistenciaPorcentaje: number | null;
  activo?: boolean;
}

export class Estudiante {
  readonly id: string;
  readonly nombre: string;
  readonly curso: string;
  readonly telefono: string | null;
  readonly notaPromedio: number | null;
  readonly asistenciaPorcentaje: number | null;
  readonly activo: boolean;

  constructor(datos: DatosEstudiante) {
    this.id = datos.id;
    this.nombre = datos.nombre;
    this.curso = datos.curso;
    this.telefono = datos.telefono ?? null;
    this.notaPromedio = datos.notaPromedio;
    this.asistenciaPorcentaje = datos.asistenciaPorcentaje;
    this.activo = datos.activo ?? true;
  }

  tieneTelefono(): boolean {
    return Boolean(this.telefono && this.telefono.trim().length > 0);
  }
}