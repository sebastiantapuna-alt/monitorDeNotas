import { describe, expect, it } from 'vitest';
import { Estudiante } from '../src/domain/Estudiante.js';
import { EnviarAvisos } from '../src/application/EnviarAvisos.js';
import type { EstudianteEnRiesgo } from '../src/application/SincronizarHoja.js';
import type {
  NuevoAviso,
  RepositorioEnviosPort,
  ReservaAviso,
} from '../src/application/ports/RepositorioEnviosPort.js';
import type {
  NotificadorWhatsAppPort,
  ResultadoEnvioWhatsApp,
} from '../src/application/ports/NotificadorWhatsAppPort.js';
import type { Aviso, EstadoAviso } from '../src/domain/Aviso.js';

class FakeEnviosRepo implements RepositorioEnviosPort {
  private readonly avisos = new Map<string, Aviso>();
  private contador = 0;

  async reservar(aviso: NuevoAviso): Promise<ReservaAviso> {
    const existing = Array.from(this.avisos.values()).find((item) => item.claveUnica === aviso.claveUnica);
    if (existing) {
      if (existing.estado !== 'failed' && existing.estado !== 'no_contact') {
        return { reservada: false };
      }
      existing.estado = aviso.estado;
      existing.error = aviso.error ?? null;
      return { aviso: { ...existing }, reservada: true };
    }
    return { aviso: await this.crear(aviso), reservada: true };
  }

  async crear(aviso: NuevoAviso): Promise<Aviso> {
    this.contador++;
    const creado: Aviso = {
      id: `aviso-${this.contador}`,
      estudianteId: aviso.estudianteId,
      motivo: aviso.motivo,
      periodo: aviso.periodo,
      claveUnica: aviso.claveUnica,
      estado: aviso.estado,
      fechaEnvio: null,
      error: aviso.error ?? null,
    };
    this.avisos.set(creado.id, creado);
    return creado;
  }

  async actualizarEstado(
    id: string,
    estado: EstadoAviso,
    error?: string | null,
  ): Promise<void> {
    const aviso = this.avisos.get(id);
    if (!aviso) return;
    aviso.estado = estado;
    aviso.error = error ?? null;
    if (estado === 'sent') {
      aviso.fechaEnvio = new Date();
    }
  }

  async listarPorDocente(): Promise<Aviso[]> {
    return Array.from(this.avisos.values());
  }

  obtenerTodos(): Aviso[] {
    return Array.from(this.avisos.values());
  }
}

class FakeNotificador implements NotificadorWhatsAppPort {
  public enviados: { telefono: string; mensaje: string }[] = [];
  public debeFallar = false;

  async enviar(
    telefono: string,
    mensaje: string,
  ): Promise<ResultadoEnvioWhatsApp> {
    this.enviados.push({ telefono, mensaje });
    if (this.debeFallar) {
      return { ok: false, error: 'Fallo simulado' };
    }
    return { ok: true };
  }
}

function estudianteEnRiesgo(
  id: string,
  telefono: string | null,
): EstudianteEnRiesgo {
  return {
    estudiante: new Estudiante({
      id,
      nombre: `Estudiante ${id}`,
      curso: '1A',
      telefono,
      notaPromedio: 40,
      asistenciaPorcentaje: 60,
    }),
    motivos: ['bajo_rendimiento', 'baja_asistencia'],
  };
}

describe('EnviarAvisos', () => {
  it('no repite un aviso en el mismo periodo (T09)', async () => {
    const repo = new FakeEnviosRepo();
    const notificador = new FakeNotificador();
    const caso = new EnviarAvisos(repo, notificador);

    const estudiantes = [estudianteEnRiesgo('e1', '70000001')];

    const primera = await caso.ejecutar(estudiantes, '2026-1');
    expect(primera.enviados).toBe(1);
    expect(notificador.enviados).toHaveLength(1);

    const segunda = await caso.ejecutar(estudiantes, '2026-1');
    expect(segunda.omitidos).toBe(1);
    expect(segunda.enviados).toBe(0);
    expect(notificador.enviados).toHaveLength(1);
    expect(repo.obtenerTodos()).toHaveLength(1);
  });

  it('registra fallo y continúa con los demás estudiantes (T10)', async () => {
    const repo = new FakeEnviosRepo();
    const notificador = new FakeNotificador();
    notificador.debeFallar = true;
    const caso = new EnviarAvisos(repo, notificador);

    const estudiantes = [
      estudianteEnRiesgo('e1', '70000001'),
      estudianteEnRiesgo('e2', '70000002'),
    ];

    const resultado = await caso.ejecutar(estudiantes, '2026-1');

    expect(resultado.fallidos).toBe(2);
    expect(resultado.enviados).toBe(0);
    expect(repo.obtenerTodos()).toHaveLength(2);
    expect(repo.obtenerTodos().every((a) => a.estado === 'failed')).toBe(true);
  });

  it('marca no_contact cuando el estudiante no tiene teléfono', async () => {
    const repo = new FakeEnviosRepo();
    const notificador = new FakeNotificador();
    const caso = new EnviarAvisos(repo, notificador);

    const resultado = await caso.ejecutar(
      [estudianteEnRiesgo('e1', null)],
      '2026-1',
    );

    expect(resultado.sinContacto).toBe(1);
    expect(notificador.enviados).toHaveLength(0);
    expect(repo.obtenerTodos()[0].estado).toBe('no_contact');
  });

  it('reintenta avisos fallidos y actualiza el mismo registro', async () => {
    const repo = new FakeEnviosRepo();
    const notificador = new FakeNotificador();
    notificador.debeFallar = true;
    const caso = new EnviarAvisos(repo, notificador);
    const estudiante = [estudianteEnRiesgo('e1', '70000001')];

    const primera = await caso.ejecutar(estudiante, '2026-1');
    notificador.debeFallar = false;
    const segunda = await caso.ejecutar(estudiante, '2026-1');

    expect(primera.fallidos).toBe(1);
    expect(segunda.enviados).toBe(1);
    expect(repo.obtenerTodos()).toHaveLength(1);
    expect(repo.obtenerTodos()[0].estado).toBe('sent');
    expect(notificador.enviados).toHaveLength(2);
  });
});