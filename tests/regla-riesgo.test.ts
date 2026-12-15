import { describe, expect, it } from 'vitest';
import { Estudiante } from '../src/domain/Estudiante.js';
import { ReglaDeRiesgo } from '../src/domain/ReglaDeRiesgo.js';

function crearEstudiante(
  notaPromedio: number | null,
  asistenciaPorcentaje: number | null,
): Estudiante {
  return new Estudiante({
    id: 'est-1',
    nombre: 'Estudiante Demo',
    curso: '1A',
    telefono: '70000000',
    notaPromedio,
    asistenciaPorcentaje,
  });
}

describe('ReglaDeRiesgo', () => {
  const regla = new ReglaDeRiesgo({ notaMinima: 51, asistenciaMinima: 70 });

  it('marca bajo rendimiento si la nota es menor a 51 (T05)', () => {
    expect(regla.evaluar(crearEstudiante(45, 95))).toEqual({
      enRiesgo: true,
      motivos: ['bajo_rendimiento'],
    });
  });

  it('marca bajo rendimiento con nota 50 (T05)', () => {
    expect(regla.evaluar(crearEstudiante(50, 95))).toEqual({
      enRiesgo: true,
      motivos: ['bajo_rendimiento'],
    });
  });

  it('no marca riesgo con nota 51 y asistencia 70 % (T06)', () => {
    expect(regla.evaluar(crearEstudiante(51, 70))).toEqual({
      enRiesgo: false,
      motivos: [],
    });
  });

  it('marca baja asistencia con 69 % (T07)', () => {
    expect(regla.evaluar(crearEstudiante(80, 69))).toEqual({
      enRiesgo: true,
      motivos: ['baja_asistencia'],
    });
  });

  it('marca ambos motivos cuando hay nota y asistencia bajas', () => {
    expect(regla.evaluar(crearEstudiante(40, 60))).toEqual({
      enRiesgo: true,
      motivos: ['bajo_rendimiento', 'baja_asistencia'],
    });
  });

  it('no marca riesgo si el estudiante todavía no tiene notas', () => {
    expect(regla.evaluar(crearEstudiante(null, null))).toEqual({
      enRiesgo: false,
      motivos: [],
    });
  });
});