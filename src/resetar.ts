import { existsSync, renameSync } from 'node:fs';
import { arquivoAuditoria } from './terminal.js';

/** Guarda a auditoria atual e começa do zero, para repetir a demo. */
if (existsSync(arquivoAuditoria)) {
  const destino = arquivoAuditoria.replace('.jsonl', `-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
  renameSync(arquivoAuditoria, destino);
  console.log(`Auditoria anterior guardada em ${destino}`);
} else console.log('Nada para resetar.');
