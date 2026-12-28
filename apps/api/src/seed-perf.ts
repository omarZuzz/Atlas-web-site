import 'dotenv/config';
import { runPerfSeed } from './database/run-perf-seed.js';

/** 1.000 paquetes para medir el listado (RNF-CRU-08): `npm run db:seed:perf` (`-- --remove` los borra). */
runPerfSeed({ remove: process.argv.includes('--remove') }).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
