import { Pool } from 'pg';
import type {
  RepositorioUsuariosPort,
  RolUsuario,
  Usuario,
} from '../../application/ports/RepositorioUsuariosPort.js';

interface UsuarioRow {
  id: string;
  email: string;
  password_hash: string;
  rol: string;
}

export class PostgresUsuariosRepository implements RepositorioUsuariosPort {
  constructor(private readonly pool: Pool) {}

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const { rows } = await this.pool.query<UsuarioRow>(
      `SELECT id, email, password_hash, rol
       FROM usuarios
       WHERE email = $1
       LIMIT 1`,
      [email],
    );

    return rows[0] ? this.mapear(rows[0]) : null;
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    const { rows } = await this.pool.query<UsuarioRow>(
      `SELECT id, email, password_hash, rol
       FROM usuarios
       WHERE id = $1
       LIMIT 1`,
      [id],
    );

    return rows[0] ? this.mapear(rows[0]) : null;
  }

  private mapear(row: UsuarioRow): Usuario {
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      rol: row.rol as RolUsuario,
    };
  }
}