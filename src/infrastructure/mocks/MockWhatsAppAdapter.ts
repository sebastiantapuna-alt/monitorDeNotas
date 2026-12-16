import type { NotificadorWhatsAppPort, ResultadoEnvioWhatsApp } from '../../application/ports/NotificadorWhatsAppPort.js';

export class MockWhatsAppAdapter implements NotificadorWhatsAppPort {
  readonly mensajesSimulados: Array<{ telefono: string; mensaje: string }> = [];

  async enviar(telefono: string, mensaje: string): Promise<ResultadoEnvioWhatsApp> {
    this.mensajesSimulados.push({ telefono, mensaje });
    return { ok: true };
  }
}
