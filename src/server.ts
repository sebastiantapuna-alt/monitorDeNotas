import { app } from './app.js';
import { databaseConfigured, initializeDatabase } from './infrastructure/database/PostgresStore.js';

const PORT = process.env.PORT || 3000;

async function start(): Promise<void> {
  if (databaseConfigured) await initializeDatabase();
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
  });
}

start().catch((error: unknown) => {
  console.error('No se pudo inicializar la base de datos', error);
  process.exitCode = 1;
});
