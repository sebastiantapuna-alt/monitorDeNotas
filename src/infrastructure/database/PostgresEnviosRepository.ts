import { Pool } from 'pg';
import type { Aviso, EstadoAviso } from '../../domain/Aviso.js';
import type {
  NuevoAviso,
  RepositorioEnviosPort,
  ReservaAviso,
} from '../../application/ports/RepositorioEnviosPort.js';

interface AvisoRow {
  id: string;
  estudiante_id: string;
  motivo: string;
  periodo: string;
  clave_unica: string;
  estado: string;
  fecha_envio: Date | null;
  error: string | null;
}

export class PostgresEnviosRepository implements RepositorioEnviosPort {
  constructor(private readonly pool: Pool) {}

  async reservar(aviso: NuevoAviso): Promise<ReservaAviso> {
    const { rows } = await this.pool.query<AvisoRow>(
      `INSERT INTO avisos
        (estudiante_id, motivo, periodo, clave_unica, estado, error)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (clave_unica) DO UPDATE
       SET estado = EXCLUDED.estado, error = EXCLUDED.error
       WHERE avisos.estado IN ('failed', 'no_contact')
       RETURNING id, estudiante_id, motivo, periodo, clave_unica,
                 estado, fecha_envio, error`,
      [aviso.estudianteId, aviso.motivo, aviso.periodo, aviso.claveUnica, aviso.estado, aviso.error ?? null],
    );
    if (!rows[0]) return { reservada: false };
    return { aviso: this.mapear(rows[0]), reservada: true };
  }

  async crear(aviso: NuevoAviso): Promise<Aviso> {
    const { rows } = await this.pool.query<AvisoRow>(
      `INSERT INTO avisos
        (estudiante_id, motivo, periodo, clave_unica, estado, error)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, estudiante_id, motivo, periodo, clave_unica,
                 estado, fecha_envio, error`,
      [
        aviso.estudianteId,
        aviso.motivo,
        aviso.periodo,
        aviso.claveUnica,
        aviso.estado,
        aviso.error ?? null,
      ],
    );

    return this.mapear(rows[0]);
  }

  async actualizarEstado(
    id: string,
    estado: EstadoAviso,
    error?: string | null,
  ): Promise<void> {
    await this.pool.query(
      `UPDATE avisos
       SET estado = $2,
           error = $3,
           fecha_envio = CASE WHEN $2 = 'sent' THEN NOW() ELSE fecha_envio END
       WHERE id = $1`,
      [id, estado, error ?? null],
    );
  }

  async listarPorDocente(docenteId: string): Promise<Aviso[]> {
    const { rows } = await this.pool.query<AvisoRow>(
      `SELECT a.id, a.estudiante_id, a.motivo, a.periodo, a.clave_unica,
              a.estado, a.fecha_envio, a.error
       FROM avisos a
       JOIN estudiantes e ON e.id = a.estudiante_id
       WHERE e.docente_id = $1
       ORDER BY a.creado_en DESC`,
      [docenteId],
    );

    return rows.map((row) => this.mapear(row));
  }

  private mapear(row: AvisoRow): Aviso {
    return {
      id: row.id,
      estudianteId: row.estudiante_id,
      motivo: row.motivo,
      periodo: row.periodo,
      claveUnica: row.clave_unica,
      estado: row.estado as EstadoAviso,
      fechaEnvio: row.fecha_envio,
      error: row.error,
    };
  }
}