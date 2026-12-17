import type { Aviso, EstadoAviso } from '../../domain/Aviso.js';

export interface NuevoAviso {
  estudianteId: string;
  motivo: string;
  periodo: string;
  claveUnica: string;
  estado: EstadoAviso;
  error?: string | null;
}

export type ReservaAviso =
  | { aviso: Aviso; reservada: true }
  | { reservada: false };

export interface RepositorioEnviosPort {
  reservar(aviso: NuevoAviso): Promise<ReservaAviso>;
  crear(aviso: NuevoAviso): Promise<Aviso>;
  actualizarEstado(
    id: string,
    estado: EstadoAviso,
    error?: string | null,
  ): Promise<void>;
  listarPorDocente(docenteId: string): Promise<Aviso[]>;
}