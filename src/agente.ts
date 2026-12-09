import { executarAgente } from './motor.js';
import { contextoDoTerminal, cor } from './terminal.js';

/** npm run agente — o Gemini decide, usando as mesmas ferramentas e a mesma carteira. */
const chave = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
if (!chave) {
  console.error(cor.vermelho('Defina GOOGLE_GENERATIVE_AI_API_KEY no .env (chave do Google AI Studio). Sem chave, use: npm run demo'));
  process.exit(1);
}
await executarAgente(contextoDoTerminal(), chave);
