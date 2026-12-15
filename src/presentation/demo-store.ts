import { randomBytes } from 'node:crypto';
import { compare, hash, hashSync } from 'bcryptjs';

export type UserRole = 'docente' | 'administrativo';

export interface DemoUser {
  id: string;
  schoolId: string;
  role: UserRole;
  email: string;
  fullName: string;
  courseId?: string;
  studentIds: string[];
}

interface StoredUser extends DemoUser {
  passwordHash: string;
}

export interface DemoStudent {
  id: string;
  name: string;
  courseId: string;
  grade: number;
  attendance: number;
}

export interface DemoCourse {
  id: string;
  name: string;
  schoolId: string;
}

export const DEMO_ACCOUNTS_ENABLED = process.env.NODE_ENV !== 'production';
export const DEMO_CREDENTIALS = {
  docente: { email: 'docente@demo.edu', password: 'DocenteDemo2026!' },
  administrativo: { email: 'admin@demo.edu', password: 'AdminDemo2026!' },
};

const DEMO_SCHOOL_ID = 'colegio-demo';
const users = new Map<string, StoredUser>();
const usersByEmail = new Map<string, string>();
const dummyPasswordHash = hashSync(randomBytes(32).toString('hex'), 12);

export const demoCourses: DemoCourse[] = [
  { id: 'course-2b', name: '2.º B', schoolId: DEMO_SCHOOL_ID },
  { id: 'course-3a', name: '3.º A', schoolId: DEMO_SCHOOL_ID },
  { id: 'course-1c', name: '1.º C', schoolId: DEMO_SCHOOL_ID },
];

export const demoStudents: DemoStudent[] = [
  { id: 'EST-024', name: 'Estudiante 01', courseId: 'course-2b', grade: 48, attendance: 82 },
  { id: 'EST-051', name: 'Estudiante 03', courseId: 'course-2b', grade: 45, attendance: 62 },
  { id: 'EST-037', name: 'Estudiante 02', courseId: 'course-3a', grade: 67, attendance: 64 },
  { id: 'EST-063', name: 'Estudiante 04', courseId: 'course-1c', grade: 76, attendance: 88 },
];

function addUser(user: DemoUser, password: string): void {
  const storedUser: StoredUser = { ...user, passwordHash: hashSync(password, 12) };
  users.set(user.id, storedUser);
  usersByEmail.set(user.email.toLocaleLowerCase('en-US'), user.id);
}

if (DEMO_ACCOUNTS_ENABLED) {
  addUser({
    id: 'user-demo-teacher-2b',
    schoolId: DEMO_SCHOOL_ID,
    role: 'docente',
    email: DEMO_CREDENTIALS.docente.email,
    fullName: 'Docente de demostración',
    courseId: 'course-2b',
    studentIds: ['EST-024', 'EST-051'],
  }, DEMO_CREDENTIALS.docente.password);
  addUser({
    id: 'user-demo-admin',
    schoolId: DEMO_SCHOOL_ID,
    role: 'administrativo',
    email: DEMO_CREDENTIALS.administrativo.email,
    fullName: 'Administración de demostración',
    studentIds: [],
  }, DEMO_CREDENTIALS.administrativo.password);
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const id = usersByEmail.get(email.trim().toLocaleLowerCase('en-US'));
  return id ? users.get(id) : undefined;
}

export function getPublicUser(user: StoredUser): DemoUser {
  return {
    id: user.id,
    schoolId: user.schoolId,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
    courseId: user.courseId,
    studentIds: [...user.studentIds],
  };
}

export function verifyPassword(user: StoredUser | undefined, password: string): Promise<boolean> {
  return compare(password, user?.passwordHash ?? dummyPasswordHash);
}

export function getUserById(id: string): DemoUser | undefined {
  const user = users.get(id);
  return user ? getPublicUser(user) : undefined;
}

export function listTeachers(schoolId: string): DemoUser[] {
  return [...users.values()]
    .filter((user) => user.role === 'docente' && user.schoolId === schoolId)
    .map(getPublicUser);
}

export async function createTeacher(input: {
  email: string;
  fullName: string;
  password: string;
  courseId: string;
  studentIds: string[];
}, schoolId: string): Promise<'created' | 'email-exists' | 'invalid-course' | 'invalid-students'> {
  const email = input.email.trim().toLocaleLowerCase('en-US');
  if (usersByEmail.has(email)) return 'email-exists';

  const course = demoCourses.find((item) => item.id === input.courseId && item.schoolId === schoolId);
  if (!course) return 'invalid-course';

  const selectedIds = [...new Set(input.studentIds)];
  const studentsInCourse = demoStudents.filter((student) => student.courseId === course.id);
  if (selectedIds.length === 0 || selectedIds.some((id) => !studentsInCourse.some((student) => student.id === id))) {
    return 'invalid-students';
  }

  const passwordHash = await hash(input.password, 12);
  if (usersByEmail.has(email)) return 'email-exists';
  const user: DemoUser = {
    id: `teacher-${randomBytes(12).toString('hex')}`,
    schoolId,
    role: 'docente',
    email,
    fullName: input.fullName.trim(),
    courseId: course.id,
    studentIds: selectedIds,
  };
  users.set(user.id, { ...user, passwordHash });
  usersByEmail.set(email, user.id);
  return 'created';
}
