import type { EstudianteEnRiesgo } from './SincronizarHoja.js';
import type { NotificadorWhatsAppPort } from './ports/NotificadorWhatsAppPort.js';
import type { RepositorioEnviosPort } from './ports/RepositorioEnviosPort.js';
import { claveAviso, motivoComoTexto } from '../domain/Aviso.js';

export interface ResumenEnvios {
  enviados: number;
  fallidos: number;
  omitidos: number;
  sinContacto: number;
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
    };

    for (const { estudiante, motivos } of estudiantesEnRiesgo) {
      const motivo = motivoComoTexto(motivos);
      const clave = claveAviso(estudiante.id, motivos, periodo);

      if (await this.repositorio.existeEnvio(clave)) {
        resumen.omitidos++;
        continue;
      }

      const telefono = estudiante.telefono;

      if (!telefono || telefono.trim().length === 0) {
        await this.repositorio.crear({
          estudianteId: estudiante.id,
          motivo,
          periodo,
          claveUnica: clave,
          estado: 'no_contact',
          error: 'Estudiante sin teléfono registrado',
        });
        resumen.sinContacto++;
        continue;
      }

      const aviso = await this.repositorio.crear({
        estudianteId: estudiante.id,
        motivo,
        periodo,
        claveUnica: clave,
        estado: 'pending',
      });

      const mensaje =
        `Alerta académica: ${estudiante.nombre} (${estudiante.curso}) ` +
        `está en riesgo por ${motivos.join(', ')} en el periodo ${periodo}.`;

      try {
        const resultado = await this.notificador.enviar(telefono, mensaje);

        if (resultado.ok) {
          await this.repositorio.actualizarEstado(aviso.id, 'sent', null);
          resumen.enviados++;
        } else {
          await this.repositorio.actualizarEstado(
            aviso.id,
            'failed',
            resultado.error ?? 'Error de envío',
          );
          resumen.fallidos++;
        }
      } catch (error) {
        await this.repositorio.actualizarEstado(
          aviso.id,
          'failed',
          error instanceof Error ? error.message : 'Error inesperado',
        );
        resumen.fallidos++;
      }
    }

    return resumen;
  }
}