import { config } from '../config.js';
import type { Contexto, Evento } from '../contexto.js';
import { AuditoriaEmMemoria, lerIndicadores, lerVendas } from '../dados.js';
import { executarAgente, executarRoteiro } from '../motor.js';

/**
 * Função web (Vercel ou servidor local). GET /api/rodar?info=1 devolve os dados da página;
 * GET /api/rodar?motor=roteiro|gemini&aprovar=sim|nao executa e transmite os eventos (NDJSON).
 * Cada execução usa uma auditoria em memória nova: a demo sempre começa do zero.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const token = process.env.DEMO_TOKEN;
  const autorizado = !token || url.searchParams.get('token') === token;
  const chaveGemini = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (url.searchParams.has('info')) {
    const indicadores = Object.fromEntries(lerIndicadores().map((i) => [i.id, { nome: i.nome, status: i.status }]));
    return Response.json({
      gemini: Boolean(chaveGemini),
      testnet: config.modo === 'testnet',
      protegido: Boolean(token),
      modelo: config.modelo,
      politica: {
        percentualBonus: config.percentualBonus,
        limitePorPagamentoUsdc: config.limitePorPagamentoUsdc,
        orcamentoDiarioUsdc: config.orcamentoDiarioUsdc,
        aprovacaoHumanaAcimaDeUsdc: config.aprovacaoHumanaAcimaDeUsdc,
      },
      vendas: lerVendas().map((v) => ({ ...v, indicador: v.indicadoPor ? indicadores[v.indicadoPor] : null })),
    });
  }

  const motor = url.searchParams.get('motor') === 'gemini' ? 'gemini' : 'roteiro';
  const aprovar = url.searchParams.get('aprovar') !== 'nao';
  const pausaMs = Math.min(Math.max(Number(url.searchParams.get('pausa') ?? 900), 0), 2000);
  // Pagamento real e Gemini só com o token do palestrante (quando DEMO_TOKEN estiver definido)
  const modo = config.modo === 'testnet' && autorizado ? 'testnet' : 'simulado';

  const corpo = new ReadableStream<Uint8Array>({
    async start(controller) {
      const codificador = new TextEncoder();
      const emitir = (e: Evento) => controller.enqueue(codificador.encode(JSON.stringify(e) + '\n'));
      const ctx: Contexto = {
        modo,
        auditoria: new AuditoriaEmMemoria(),
        aprovar: async () => ({ aprovado: aprovar, automatica: true }),
        emitir,
        pausaMs,
      };
      try {
        if (motor === 'gemini') {
          if (!chaveGemini) throw new Error('Gemini não configurado neste servidor (GOOGLE_GENERATIVE_AI_API_KEY).');
          if (!autorizado) throw new Error('O modo Gemini exige o token do palestrante.');
          await executarAgente(ctx, chaveGemini);
        } else {
          await executarRoteiro(ctx);
        }
      } catch (erro) {
        emitir({ tipo: 'erro', mensagem: erro instanceof Error ? erro.message : String(erro) });
      }
      controller.close();
    },
  });

  return new Response(corpo, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' },
  });
}
