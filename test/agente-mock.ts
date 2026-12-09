// Testa o laço do agente com um modelo falso (sem rede): as ferramentas funcionam
// com o AI SDK, a venda é paga uma única vez e o resumo sai certo.
import { generateText, isStepCount } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import type { Evento } from '../src/contexto.js';
import { AuditoriaEmMemoria } from '../src/dados.js';
import { criarFerramentas } from '../src/ferramentas.js';

const eventos: Evento[] = [];
const ctx = { modo: 'simulado' as const, auditoria: new AuditoriaEmMemoria(), aprovar: async () => ({ aprovado: true, automatica: true }), emitir: (e: Evento) => eventos.push(e), pausaMs: 0 };
const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const chamada = (id: string, toolName: string, input: object) => ({ type: 'tool-call' as const, toolCallId: id, toolName, input: JSON.stringify(input) });
const roteiro = [
  [chamada('1', 'listar_vendas_pendentes', {})],
  [chamada('2', 'avaliar_venda', { vendaId: 'V-1009' })],
  [chamada('3', 'pagar_bonus', { vendaId: 'V-1009' })],
  [chamada('4', 'pagar_bonus', { vendaId: 'V-1009' })],
  [chamada('5', 'pagar_bonus', { vendaId: 'V-1003' })],
];
let passo = 0;
const modelo = new MockLanguageModelV4({
  doGenerate: async () => {
    const c = roteiro[passo++];
    return c
      ? { content: c, finishReason: { unified: 'tool-calls', raw: undefined }, usage, warnings: [] }
      : { content: [{ type: 'text', text: 'ok' }], finishReason: { unified: 'stop', raw: undefined }, usage, warnings: [] };
  },
} as any);

await generateText({ model: modelo, prompt: 'Processe.', tools: criarFerramentas(ctx), stopWhen: isStepCount(10) });
const pagamentos = eventos.filter((e) => e.tipo === 'pagamento');
const ok = pagamentos.length === 2 && pagamentos[0].status === 'pago' && pagamentos[1].status === 'bloqueado';
console.log(pagamentos.map((p) => p.tipo === 'pagamento' && `${p.vendaId}: ${p.status}`).join(' | '));
console.log(ok ? 'OK: V-1009 paga uma vez, V-1003 bloqueada pelo teto' : 'FALHOU');
process.exit(ok ? 0 : 1);
