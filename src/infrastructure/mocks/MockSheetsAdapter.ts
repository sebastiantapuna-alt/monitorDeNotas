import { Estudiante } from '../../domain/Estudiante.js';
import type { FilaInvalida, LecturaHoja, LectorHojaPort } from '../../application/ports/LectorHojaPort.js';

interface RawStudentRow {
  fila: number;
  id: unknown;
  nombre: unknown;
  curso: unknown;
  telefono: unknown;
  notaPromedio: unknown;
  asistenciaPorcentaje: unknown;
}

const rows: RawStudentRow[] = [
  { fila: 2, id: 'EST-024', nombre: 'Estudiante 01', curso: '2.º B', telefono: '+59170000001', notaPromedio: 48, asistenciaPorcentaje: 82 },
  { fila: 3, id: 'EST-051', nombre: 'Estudiante 03', curso: '2.º B', telefono: null, notaPromedio: 45, asistenciaPorcentaje: 62 },
  { fila: 4, id: 'EST-037', nombre: 'Estudiante 02', curso: '3.º A', telefono: '+59170000003', notaPromedio: 67, asistenciaPorcentaje: 64 },
  { fila: 5, id: 'EST-063', nombre: 'Estudiante 04', curso: '1.º C', telefono: '+59170000004', notaPromedio: 76, asistenciaPorcentaje: 88 },
  { fila: 18, id: '', nombre: 'Registro sin identificador', curso: '2.º B', telefono: null, notaPromedio: 48, asistenciaPorcentaje: 81 },
  { fila: 27, id: 'EST-027', nombre: 'Registro con asistencia inválida', curso: '2.º B', telefono: null, notaPromedio: 60, asistenciaPorcentaje: '—' },
];

function isPercentage(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

function validateRow(row: RawStudentRow): string | undefined {
  if (typeof row.id !== 'string' || row.id.trim().length === 0) return 'Falta el identificador del estudiante';
  if (typeof row.nombre !== 'string' || row.nombre.trim().length === 0) return 'Falta el nombre del estudiante';
  if (typeof row.curso !== 'string' || row.curso.trim().length === 0) return 'Falta el curso';
  if (!isPercentage(row.notaPromedio)) return 'La nota debe ser numérica y estar entre 0 y 100';
  if (!isPercentage(row.asistenciaPorcentaje)) return 'La asistencia debe ser numérica y estar entre 0 y 100';
  if (row.telefono !== null && typeof row.telefono !== 'string') return 'El teléfono debe ser texto';
  return undefined;
}

export class MockSheetsAdapter implements LectorHojaPort {
  async leer(curso?: string): Promise<LecturaHoja> {
    const selectedRows = rows.filter((row) => !curso || row.curso === curso);
    const estudiantes: Estudiante[] = [];
    const filasInvalidas: FilaInvalida[] = [];

    for (const row of selectedRows) {
      const error = validateRow(row);
      if (error) {
        filasInvalidas.push({
          fila: row.fila,
          mensaje: error,
          valor: typeof row.asistenciaPorcentaje === 'string'
            ? row.asistenciaPorcentaje
            : typeof row.id === 'string' ? row.id || 'Celda vacía' : 'Valor inválido',
        });
        continue;
      }

      estudiantes.push(new Estudiante({
        id: row.id as string,
        nombre: row.nombre as string,
        curso: row.curso as string,
        telefono: row.telefono as string | null,
        notaPromedio: row.notaPromedio as number,
        asistenciaPorcentaje: row.asistenciaPorcentaje as number,
      }));
    }

    return { estudiantes, filasInvalidas };
  }
}
