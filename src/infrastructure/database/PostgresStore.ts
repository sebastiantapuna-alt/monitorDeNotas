import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { hashSync } from 'bcryptjs';
import type { Aviso, EstadoAviso } from '../../domain/Aviso.js';
import { Estudiante } from '../../domain/Estudiante.js';

export interface PersistentUser {
  id: string;
  schoolId: string;
  role: 'docente' | 'administrativo';
  email: string;
  fullName: string;
  courseId?: string;
  studentIds: string[];
}

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  rol: 'docente' | 'director' | 'admin';
  nombre: string;
  institucion_id: string;
  curso_id: string | null;
}

interface StudentRow {
  id: string;
  nombre: string;
  curso: string;
  telefono: string | null;
  nota_promedio: number | null;
  asistencia_porcentaje: number | null;
  activo: boolean;
}

const connectionString = process.env.DATABASE_URL;
export const databaseConfigured = Boolean(connectionString);
export const pool = connectionString ? new Pool({ connectionString }) : null;

const DEMO_USERS = [
  { id: '00000000-0000-0000-0000-000000000001', email: 'docente@demo.edu', password: 'DocenteDemo2026!', nombre: 'Docente de demostración', rol: 'docente', cursoId: 'course-2b' },
  { id: '00000000-0000-0000-0000-000000000002', email: 'admin@demo.edu', password: 'AdminDemo2026!', nombre: 'Administración de demostración', rol: 'admin', cursoId: null },
] as const;

const DEMO_STUDENTS = [
  ['00000000-0000-0000-0000-000000000101', 'Estudiante 01', 'course-2b', '+59170000001', 48, 82],
  ['00000000-0000-0000-0000-000000000102', 'Estudiante 03', 'course-2b', '+59170000002', 45, 62],
  ['00000000-0000-0000-0000-000000000103', 'Estudiante 02', 'course-3a', '+59170000003', 67, 64],
  ['00000000-0000-0000-0000-000000000104', 'Estudiante 04', 'course-1c', '+59170000004', 76, 88],
] as const;

function assertPool(): Pool {
  if (!pool) throw new Error('DATABASE_URL no está configurado');
  return pool;
}

function mapUser(row: UserRow, studentIds: string[]): PersistentUser {
  return {
    id: row.id,
    schoolId: row.institucion_id,
    role: row.rol === 'docente' ? 'docente' : 'administrativo',
    email: row.email,
    fullName: row.nombre,
    courseId: row.curso_id ?? undefined,
    studentIds,
  };
}

async function studentIdsFor(poolInstance: Pool, userId: string): Promise<string[]> {
  const result = await poolInstance.query<{ id: string }>('SELECT id FROM estudiantes WHERE docente_id = $1 AND activo = TRUE ORDER BY creado_en', [userId]);
  return result.rows.map((row) => row.id);
}

export async function initializeDatabase(): Promise<void> {
  const db = assertPool();
  await db.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
  const schema = await readFile(resolve(process.cwd(), 'src/infrastructure/database/schema.sql'), 'utf8');
  await db.query(schema);
  const count = await db.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM usuarios');
  if (Number(count.rows[0]?.count ?? 0) > 0) return;

  await db.query('BEGIN');
  try {
    for (const user of DEMO_USERS) {
      await db.query(
        `INSERT INTO usuarios (id, email, password_hash, rol, nombre, institucion_id, curso_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [user.id, user.email, hashSync(user.password, 12), user.rol, user.nombre, 'colegio-demo', user.cursoId],
      );
    }
    for (const [id, nombre, curso, telefono, nota, asistencia] of DEMO_STUDENTS) {
      await db.query(
        `INSERT INTO estudiantes (id, docente_id, nombre, curso, telefono, nota_promedio, asistencia_porcentaje)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, DEMO_USERS[0].id, nombre, curso, telefono, nota, asistencia],
      );
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

export async function findUserByEmail(email: string): Promise<(PersistentUser & { passwordHash: string }) | undefined> {
  const db = assertPool();
  const result = await db.query<UserRow>('SELECT * FROM usuarios WHERE email = $1 LIMIT 1', [email.trim().toLocaleLowerCase('en-US')]);
  const row = result.rows[0];
  if (!row) return undefined;
  return { ...mapUser(row, await studentIdsFor(db, row.id)), passwordHash: row.password_hash };
}

export async function getUserById(id: string): Promise<PersistentUser | undefined> {
  const db = assertPool();
  const result = await db.query<UserRow>('SELECT * FROM usuarios WHERE id = $1 LIMIT 1', [id]);
  const row = result.rows[0];
  return row ? mapUser(row, await studentIdsFor(db, row.id)) : undefined;
}

export async function listTeachers(schoolId: string): Promise<PersistentUser[]> {
  const db = assertPool();
  const result = await db.query<UserRow>(`SELECT * FROM usuarios WHERE institucion_id = $1 AND rol = 'docente' ORDER BY nombre`, [schoolId]);
  return Promise.all(result.rows.map(async (row) => mapUser(row, await studentIdsFor(db, row.id))));
}

export async function createTeacher(input: { email: string; fullName: string; password: string; courseId: string; studentIds: string[] }, schoolId: string): Promise<'created' | 'email-exists' | 'invalid-course' | 'invalid-students'> {
  const db = assertPool();
  const email = input.email.trim().toLocaleLowerCase('en-US');
  const existing = await db.query('SELECT 1 FROM usuarios WHERE email = $1', [email]);
  if (existing.rowCount) return 'email-exists';
  const students = await db.query<{ id: string }>('SELECT id FROM estudiantes WHERE curso = $1 AND id = ANY($2::uuid[])', [input.courseId, input.studentIds]);
  if (!input.courseId.startsWith('course-')) return 'invalid-course';
  if (students.rowCount !== new Set(input.studentIds).size || input.studentIds.length === 0) return 'invalid-students';
  const id = randomUUID();
  await db.query('BEGIN');
  try {
    await db.query(`INSERT INTO usuarios (id, email, password_hash, rol, nombre, institucion_id, curso_id) VALUES ($1, $2, $3, 'docente', $4, $5, $6)`, [id, email, hashSync(input.password, 12), input.fullName.trim(), schoolId, input.courseId]);
    await db.query('UPDATE estudiantes SET docente_id = $1 WHERE id = ANY($2::uuid[])', [id, input.studentIds]);
    await db.query('COMMIT');
    return 'created';
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

export async function listStudentsForTeacher(user: PersistentUser): Promise<StudentRow[]> {
  const db = assertPool();
  const result = await db.query<StudentRow>('SELECT id, nombre, curso, telefono, nota_promedio, asistencia_porcentaje, activo FROM estudiantes WHERE docente_id = $1 AND activo = TRUE ORDER BY nombre', [user.id]);
  return result.rows;
}

export async function listAllStudents(): Promise<StudentRow[]> {
  const db = assertPool();
  const result = await db.query<StudentRow>('SELECT id, nombre, curso, telefono, nota_promedio, asistencia_porcentaje, activo FROM estudiantes WHERE activo = TRUE ORDER BY nombre');
  return result.rows;
}

export async function listAvisosForTeacher(user: PersistentUser): Promise<Aviso[]> {
  const db = assertPool();
  const result = await db.query<{ id: string; estudiante_id: string; motivo: string; periodo: string; clave_unica: string; estado: EstadoAviso; fecha_envio: Date | null; error: string | null }>(`SELECT a.id, a.estudiante_id, a.motivo, a.periodo, a.clave_unica, a.estado, a.fecha_envio, a.error FROM avisos a JOIN estudiantes e ON e.id = a.estudiante_id WHERE e.docente_id = $1 ORDER BY a.creado_en DESC`, [user.id]);
  return result.rows.map((row) => ({ id: row.id, estudianteId: row.estudiante_id, motivo: row.motivo, periodo: row.periodo, claveUnica: row.clave_unica, estado: row.estado, fechaEnvio: row.fecha_envio, error: row.error }));
}

export function toEstudiante(row: StudentRow): Estudiante {
  return new Estudiante({
    id: row.id,
    nombre: row.nombre,
    curso: row.curso,
    telefono: row.telefono,
    notaPromedio: row.nota_promedio,
    asistenciaPorcentaje: row.asistencia_porcentaje,
    activo: row.activo,
  });
}
