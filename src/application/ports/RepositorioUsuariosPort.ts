export type RolUsuario = 'docente' | 'director' | 'admin';

export interface Usuario {
  id: string;
  email: string;
  passwordHash: string;
  rol: RolUsuario;
}

export interface RepositorioUsuariosPort {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
}