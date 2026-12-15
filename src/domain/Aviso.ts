import type { MotivoRiesgo } from './ReglaDeRiesgo.js';

export type EstadoAviso = 'pending' | 'sent' | 'failed' | 'no_contact';

export interface Aviso {
  id: string;
  estudianteId: string;
  motivo: string;
  periodo: string;
  claveUnica: string;
  estado: EstadoAviso;
  fechaEnvio?: Date | null;
  error?: string | null;
}

export function motivoComoTexto(motivos: MotivoRiesgo[]): string {
  return [...motivos].sort().join('+');
}

export function claveAviso(
  estudianteId: string,
  motivos: MotivoRiesgo[],
  periodo: string,
): string {
  return `${estudianteId}:${motivoComoTexto(motivos)}:${periodo}`;
}