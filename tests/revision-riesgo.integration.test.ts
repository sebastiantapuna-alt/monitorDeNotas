import { describe, it, expect, vi, beforeEach } from 'vitest';

// Contratos (Puertos) para desacoplar Google Sheets, WhatsApp y PostgreSQL
interface FilaHoja {
  fila: number;
  estudianteId: string;
  nombre: string;
  nota: unknown;
  asistencia: unknown;
  telefono: string;
}

type MotivoRiesgo = 'BAJO_RENDIMIENTO' | 'BAJA_ASISTENCIA' | 'AMBOS';

interface EstudianteEnRiesgo {
  estudianteId: string;
  nombre: string;
  nota: number;
  asistencia: number;
  telefono: string;
  motivo: MotivoRiesgo;
}

interface RegistroEnvio {
  estudianteId: string;
  motivo: MotivoRiesgo;
  periodo: string;
  estado: 'ENVIADO' | 'FALLIDO';
}

interface LectorHojaPort {
  leerFilas(): Promise<FilaHoja[]>;
}

interface NotificadorWhatsAppPort {
  enviarAlerta(telefono: string, nombre: string, motivo: MotivoRiesgo): Promise<void>;
}

interface RepositorioEnviosPort {
  yaFueEnviado(estudianteId: string, motivo: MotivoRiesgo, periodo: string): Promise<boolean>;
  registrar(registro: RegistroEnvio): Promise<void>;
}

// Orquestación de referencia (mañana se reemplaza importando el caso de uso real de src/application)
async function ejecutarRevisionConMocks(
  periodo: string,
  lector: LectorHojaPort,
  notificador: NotificadorWhatsAppPort,
  repo: RepositorioEnviosPort
) {
  const filas = await lector.leerFilas();
  const enRiesgo: EstudianteEnRiesgo[] = [];
  const erroresFilas: string[] = [];

  for (const item of filas) {
    const notaValida = typeof item.nota === 'number' && item.nota >= 0 && item.nota <= 100;
    const asistValida =
      typeof item.asistencia === 'number' && item.asistencia >= 0 && item.asistencia <= 100;

    if (!item.nombre.trim() || !notaValida || !asistValida) {
      erroresFilas.push(`Fila ${item.fila}: datos inválidos`);
      continue;
    }

    const nota = item.nota as number;
    const asistencia = item.asistencia as number;
    const bajaNota = nota < 51;
    const bajaAsistencia = asistencia < 70;

    if (!bajaNota && !bajaAsistencia) {
      continue;
    }

    const motivo: MotivoRiesgo =
      bajaNota && bajaAsistencia
        ? 'AMBOS'
        : bajaNota
          ? 'BAJO_RENDIMIENTO'
          : 'BAJA_ASISTENCIA';

    enRiesgo.push({
      estudianteId: item.estudianteId,
      nombre: item.nombre,
      nota,
      asistencia,
      telefono: item.telefono,
      motivo,
    });

    const duplicado = await repo.yaFueEnviado(item.estudianteId, motivo, periodo);
    if (duplicado) {
      continue;
    }

    try {
      await notificador.enviarAlerta(item.telefono, item.nombre, motivo);
      await repo.registrar({
        estudianteId: item.estudianteId,
        motivo,
        periodo,
        estado: 'ENVIADO',
      });
    } catch {
      await repo.registrar({
        estudianteId: item.estudianteId,
        motivo,
        periodo,
        estado: 'FALLIDO',
      });
    }
  }

  return { enRiesgo, erroresFilas };
}

describe('Integración HU-01 y HU-02: Detección de riesgo y envío sin duplicados', () => {
  const lectorMock: LectorHojaPort = {
    leerFilas: vi.fn(),
  };

  const notificadorMock: NotificadorWhatsAppPort = {
    enviarAlerta: vi.fn(),
  };

  const repoMock: RepositorioEnviosPort = {
    yaFueEnviado: vi.fn(),
    registrar: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(repoMock.yaFueEnviado).mockResolvedValue(false);
    vi.mocked(notificadorMock.enviarAlerta).mockResolvedValue(undefined);
    vi.mocked(repoMock.registrar).mockResolvedValue(undefined);
  });

  it('HU-01 (Escenario 1): detecta riesgo por nota < 51, asistencia < 70 % o ambos', async () => {
    vi.mocked(lectorMock.leerFilas).mockResolvedValue([
      { fila: 2, estudianteId: 'EST-1', nombre: 'Ana Prueba', nota: 50, asistencia: 85, telefono: '+59170000001' },
      { fila: 3, estudianteId: 'EST-2', nombre: 'Luis Prueba', nota: 75, asistencia: 69, telefono: '+59170000002' },
      { fila: 4, estudianteId: 'EST-3', nombre: 'Carla Prueba', nota: 40, asistencia: 60, telefono: '+59170000003' },
    ]);

    const resultado = await ejecutarRevisionConMocks('2026-T1', lectorMock, notificadorMock, repoMock);

    expect(resultado.enRiesgo).toHaveLength(3);
    expect(resultado.enRiesgo[0].motivo).toBe('BAJO_RENDIMIENTO');
    expect(resultado.enRiesgo[1].motivo).toBe('BAJA_ASISTENCIA');
    expect(resultado.enRiesgo[2].motivo).toBe('AMBOS');
  });

  it('HU-01 (Escenario 2): no marca en riesgo a estudiantes en el límite (nota 51 y asistencia 70 %)', async () => {
    vi.mocked(lectorMock.leerFilas).mockResolvedValue([
      { fila: 2, estudianteId: 'EST-4', nombre: 'Mario Límite', nota: 51, asistencia: 70, telefono: '+59170000004' },
    ]);

    const resultado = await ejecutarRevisionConMocks('2026-T1', lectorMock, notificadorMock, repoMock);

    expect(resultado.enRiesgo).toHaveLength(0);
    expect(notificadorMock.enviarAlerta).not.toHaveBeenCalled();
  });

  it('HU-01 (Escenario 3): reporta filas con datos inválidos sin detener el resto de la hoja', async () => {
    vi.mocked(lectorMock.leerFilas).mockResolvedValue([
      { fila: 2, estudianteId: 'EST-5', nombre: 'Dato Malo', nota: 'abc', asistencia: 80, telefono: '+59170000005' },
      { fila: 3, estudianteId: 'EST-6', nombre: 'Rango Malo', nota: 120, asistencia: -5, telefono: '+59170000005' },
      { fila: 4, estudianteId: 'EST-7', nombre: 'Válido Riesgo', nota: 45, asistencia: 90, telefono: '+59170000005' },
    ]);

    const resultado = await ejecutarRevisionConMocks('2026-T1', lectorMock, notificadorMock, repoMock);

    expect(resultado.erroresFilas).toEqual([
      'Fila 2: datos inválidos',
      'Fila 3: datos inválidos',
    ]);
    expect(resultado.enRiesgo).toHaveLength(1);
    expect(resultado.enRiesgo[0].estudianteId).toBe('EST-7');
  });

  it('HU-02 (Escenario 1 y 2): envía aviso una sola vez y omite duplicados en el mismo periodo', async () => {
    vi.mocked(lectorMock.leerFilas).mockResolvedValue([
      { fila: 2, estudianteId: 'EST-1', nombre: 'Ana Prueba', nota: 48, asistencia: 80, telefono: '+59170000001' },
    ]);

    // Primera ejecución: no enviado aún
    vi.mocked(repoMock.yaFueEnviado).mockResolvedValueOnce(false);
    await ejecutarRevisionConMocks('2026-T1', lectorMock, notificadorMock, repoMock);

    expect(notificadorMock.enviarAlerta).toHaveBeenCalledTimes(1);
    expect(repoMock.registrar).toHaveBeenCalledWith({
      estudianteId: 'EST-1',
      motivo: 'BAJO_RENDIMIENTO',
      periodo: '2026-T1',
      estado: 'ENVIADO',
    });

    // Segunda ejecución: ya registrado en el periodo
    vi.mocked(repoMock.yaFueEnviado).mockResolvedValueOnce(true);
    await ejecutarRevisionConMocks('2026-T1', lectorMock, notificadorMock, repoMock);

    expect(notificadorMock.enviarAlerta).toHaveBeenCalledTimes(1);
  });

  it('HU-02 (Escenario 3): registra estado FALLIDO si WhatsApp rechaza el envío sin romper el proceso', async () => {
    vi.mocked(lectorMock.leerFilas).mockResolvedValue([
      { fila: 2, estudianteId: 'EST-8', nombre: 'Fallo API', nota: 40, asistencia: 80, telefono: '+59170000001' },
      { fila: 3, estudianteId: 'EST-9', nombre: 'Siguiente OK', nota: 42, asistencia: 80, telefono: '+59170000002' },
    ]);

    vi.mocked(notificadorMock.enviarAlerta)
      .mockRejectedValueOnce(new Error('Rate limit WhatsApp Cloud API'))
      .mockResolvedValueOnce(undefined);

    await ejecutarRevisionConMocks('2026-T1', lectorMock, notificadorMock, repoMock);

    expect(repoMock.registrar).toHaveBeenNthCalledWith(1, {
      estudianteId: 'EST-8',
      motivo: 'BAJO_RENDIMIENTO',
      periodo: '2026-T1',
      estado: 'FALLIDO',
    });
    expect(repoMock.registrar).toHaveBeenNthCalledWith(2, {
      estudianteId: 'EST-9',
      motivo: 'BAJO_RENDIMIENTO',
      periodo: '2026-T1',
      estado: 'ENVIADO',
    });
  });
});