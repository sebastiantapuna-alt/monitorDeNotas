import { EnviarAvisos } from '../../application/EnviarAvisos.js';
import { SincronizarHoja } from '../../application/SincronizarHoja.js';
import { ReglaDeRiesgo } from '../../domain/ReglaDeRiesgo.js';
import { MockEnviosRepository } from './MockEnviosRepository.js';
import { MockSheetsAdapter } from './MockSheetsAdapter.js';
import { MockWhatsAppAdapter } from './MockWhatsAppAdapter.js';

const sheetsAdapter = new MockSheetsAdapter();
const whatsAppAdapter = new MockWhatsAppAdapter();
export const demoEnviosRepository = new MockEnviosRepository();
const sincronizarHoja = new SincronizarHoja(sheetsAdapter, new ReglaDeRiesgo());
const enviarAvisos = new EnviarAvisos(demoEnviosRepository, whatsAppAdapter);

export async function leerRevision(curso?: string) {
  return sincronizarHoja.ejecutar(curso);
}

export async function revisarYNotificar(curso: string | undefined, estudianteIds: string[] | undefined, periodo: string) {
  const sincronizacion = await sincronizarHoja.ejecutar(curso);
  const enRiesgo = estudianteIds
    ? sincronizacion.enRiesgo.filter(({ estudiante }) => estudianteIds.includes(estudiante.id))
    : sincronizacion.enRiesgo;
  const resumenEnvios = await enviarAvisos.ejecutar(enRiesgo, periodo);
  return { sincronizacion, enRiesgo, resumenEnvios };
}
