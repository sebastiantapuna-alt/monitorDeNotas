CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('docente', 'director', 'admin')),
  nombre TEXT NOT NULL DEFAULT '',
  institucion_id TEXT NOT NULL DEFAULT 'colegio-demo',
  curso_id TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS estudiantes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  docente_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  curso TEXT NOT NULL,
  telefono TEXT,
  nota_promedio NUMERIC(5,2)
    CHECK (nota_promedio IS NULL OR (nota_promedio >= 0 AND nota_promedio <= 100)),
  asistencia_porcentaje NUMERIC(5,2)
    CHECK (asistencia_porcentaje IS NULL OR (asistencia_porcentaje >= 0 AND asistencia_porcentaje <= 100)),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS avisos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estudiante_id UUID NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,
  motivo TEXT NOT NULL,
  periodo TEXT NOT NULL,
  clave_unica TEXT NOT NULL UNIQUE,
  estado TEXT NOT NULL CHECK (estado IN ('pending', 'sent', 'failed', 'no_contact')),
  fecha_envio TIMESTAMPTZ,
  error TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_estudiantes_docente ON estudiantes(docente_id);
CREATE INDEX IF NOT EXISTS idx_avisos_estudiante ON avisos(estudiante_id);

-- Compatibilidad con instalaciones creadas con la primera versión del esquema.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS nombre TEXT NOT NULL DEFAULT '';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS institucion_id TEXT NOT NULL DEFAULT 'colegio-demo';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS curso_id TEXT;
