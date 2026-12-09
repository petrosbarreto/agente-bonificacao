import { executarRoteiro } from './motor.js';
import { contextoDoTerminal } from './terminal.js';

/** npm run demo — roteiro de palco, sem LLM. */
await executarRoteiro(contextoDoTerminal());
