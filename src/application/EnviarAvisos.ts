import type { EstudianteEnRiesgo } from './SincronizarHoja.js';
import type { NotificadorWhatsAppPort } from './ports/NotificadorWhatsAppPort.js';
import type { RepositorioEnviosPort } from './ports/RepositorioEnviosPort.js';
import { claveAviso, motivoComoTexto } from '../domain/Aviso.js';

export interface ResultadoAviso {
  estudianteId: string;
  motivo: string;
  estado: 'sent' | 'failed' | 'no_contact' | 'omitted';
  detalle: string;
}

export interface ResumenEnvios {
  enviados: number;
  fallidos: number;
  omitidos: number;
  sinContacto: number;
  resultados: ResultadoAviso[];
}

export class EnviarAvisos {
  constructor(
    private readonly repositorio: RepositorioEnviosPort,
    private readonly notificador: NotificadorWhatsAppPort,
  ) {}

  async ejecutar(
    estudiantesEnRiesgo: EstudianteEnRiesgo[],
    periodo: string,
  ): Promise<ResumenEnvios> {
    const resumen: ResumenEnvios = {
      enviados: 0,
      fallidos: 0,
      omitidos: 0,
      sinContacto: 0,
      resultados: [],
    };

    for (const { estudiante, motivos } of estudiantesEnRiesgo) {
      const motivo = motivoComoTexto(motivos);
      const clave = claveAviso(estudiante.id, motivos, periodo);

      const telefono = estudiante.telefono;

      if (!telefono || telefono.trim().length === 0) {
        const reserva = await this.repositorio.reservar({
          estudianteId: estudiante.id,
          motivo,
          periodo,
          claveUnica: clave,
          estado: 'no_contact',
          error: 'Estudiante sin teléfono registrado',
        });
        if (!reserva.reservada) {
          resumen.omitidos++;
          resumen.resultados.push({ estudianteId: estudiante.id, motivo, estado: 'omitted', detalle: 'Aviso ya registrado para este periodo' });
          continue;
        }
        resumen.sinContacto++;
        resumen.resultados.push({ estudianteId: estudiante.id, motivo, estado: 'no_contact', detalle: 'No hay teléfono de contacto registrado' });
        continue;
      }

      const reserva = await this.repositorio.reservar({
        estudianteId: estudiante.id,
        motivo,
        periodo,
        claveUnica: clave,
        estado: 'pending',
      });
      if (!reserva.reservada) {
        resumen.omitidos++;
        resumen.resultados.push({ estudianteId: estudiante.id, motivo, estado: 'omitted', detalle: 'Aviso ya registrado para este periodo' });
        continue;
      }
      const aviso = reserva.aviso;

      const mensaje =
        `Alerta académica: ${estudiante.nombre} (${estudiante.curso}) ` +
        `está en riesgo por ${motivos.join(', ')} en el periodo ${periodo}.`;

      try {
        const resultado = await this.notificador.enviar(telefono, mensaje);

        if (resultado.ok) {
          await this.repositorio.actualizarEstado(aviso.id, 'sent', null);
          resumen.enviados++;
          resumen.resultados.push({ estudianteId: estudiante.id, motivo, estado: 'sent', detalle: 'Aviso de prueba enviado correctamente' });
        } else {
          await this.repositorio.actualizarEstado(
            aviso.id,
            'failed',
            resultado.error ?? 'Error de envío',
          );
          resumen.fallidos++;
          resumen.resultados.push({ estudianteId: estudiante.id, motivo, estado: 'failed', detalle: 'No se pudo enviar el aviso; se puede reintentar' });
        }
      } catch (error) {
        await this.repositorio.actualizarEstado(
          aviso.id,
          'failed',
          error instanceof Error ? error.message : 'Error inesperado',
        );
        resumen.fallidos++;
        resumen.resultados.push({ estudianteId: estudiante.id, motivo, estado: 'failed', detalle: 'No se pudo enviar el aviso; se puede reintentar' });
      }
    }

    return resumen;
  }
}