export interface ResultadoEnvioWhatsApp {
  ok: boolean;
  error?: string;
}

export interface NotificadorWhatsAppPort {
  enviar(telefono: string, mensaje: string): Promise<ResultadoEnvioWhatsApp>;
}