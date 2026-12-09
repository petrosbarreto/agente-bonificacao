import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { GET } from './handler.js';

/** npm run web — mesma página e mesma função da Vercel, rodando em http://localhost:3000 */
const pagina = () => readFileSync(new URL('../../public/index.html', import.meta.url));
const porta = Number(process.env.PORT ?? 3000);

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${porta}`);
  if (url.pathname === '/api/rodar') {
    const resposta = await GET(new Request(url));
    res.writeHead(resposta.status, Object.fromEntries(resposta.headers));
    if (resposta.body) Readable.fromWeb(resposta.body as any).pipe(res);
    else res.end();
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(pagina());
}).listen(porta, () => console.log(`Agente de bonificação rodando em http://localhost:${porta}`));
