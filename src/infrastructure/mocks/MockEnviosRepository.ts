import { randomUUID } from 'node:crypto';
import type { RepositorioEnviosPort, NuevoAviso, ReservaAviso } from '../../application/ports/RepositorioEnviosPort.js';
import type { Aviso, EstadoAviso } from '../../domain/Aviso.js';

export class MockEnviosRepository implements RepositorioEnviosPort {
  private readonly avisos = new Map<string, Aviso>();
  private readonly claves = new Map<string, string>();

  async reservar(aviso: NuevoAviso): Promise<ReservaAviso> {
    const existingId = this.claves.get(aviso.claveUnica);
    if (existingId) {
      const existing = this.avisos.get(existingId);
      if (!existing) throw new Error('El índice de avisos de demostración está inconsistente.');
      if (existing.estado !== 'failed' && existing.estado !== 'no_contact') {
        return { reservada: false };
      }
      existing.estado = aviso.estado;
      existing.error = aviso.error ?? null;
      return { aviso: { ...existing }, reservada: true };
    }

    const created = await this.crear(aviso);
    return { aviso: created, reservada: true };
  }

  async crear(aviso: NuevoAviso): Promise<Aviso> {
    if (this.claves.has(aviso.claveUnica)) {
      throw new Error('Ya existe un aviso con esta clave de idempotencia.');
    }
    const created: Aviso = {
      id: randomUUID(),
      estudianteId: aviso.estudianteId,
      motivo: aviso.motivo,
      periodo: aviso.periodo,
      claveUnica: aviso.claveUnica,
      estado: aviso.estado,
      fechaEnvio: null,
      error: aviso.error ?? null,
    };
    this.avisos.set(created.id, created);
    this.claves.set(created.claveUnica, created.id);
    return { ...created };
  }

  async actualizarEstado(id: string, estado: EstadoAviso, error?: string | null): Promise<void> {
    const aviso = this.avisos.get(id);
    if (!aviso) throw new Error('No se encontró el aviso que se intentó actualizar.');
    aviso.estado = estado;
    aviso.error = error ?? null;
    if (estado === 'sent') aviso.fechaEnvio = new Date();
  }

  async listarPorDocente(docenteId: string): Promise<Aviso[]> {
    void docenteId;
    return [...this.avisos.values()].map((aviso) => ({ ...aviso }));
  }

  obtenerTodos(): Aviso[] {
    return [...this.avisos.values()].map((aviso) => ({ ...aviso }));
  }
}
