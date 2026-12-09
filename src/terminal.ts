import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import type { Contexto, Evento } from './contexto.js';
import { AuditoriaEmArquivo } from './dados.js';

const c = (codigo: string) => (t: string) => `\x1b[${codigo}m${t}\x1b[0m`;
export const cor = { negrito: c('1'), fraco: c('2'), verde: c('32'), vermelho: c('31'), amarelo: c('33'), azul: c('34'), ciano: c('36'), magenta: c('35') };
const usdc = (v: number) => `${v.toFixed(2)} USDC`;
const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

export function titulo(texto: string) {
  console.log('\n' + cor.negrito(cor.azul('━'.repeat(64))));
  console.log(cor.negrito(cor.azul(' ' + texto)));
  console.log(cor.negrito(cor.azul('━'.repeat(64))));
}

export const arquivoAuditoria = fileURLToPath(new URL('../data/auditoria.jsonl', import.meta.url));

/** Imprime os eventos do motor no terminal. */
function imprimir(e: Evento) {
  switch (e.tipo) {
    case 'inicio':
      titulo(`Agente de bonificação por indicação · ${e.motor === 'gemini' ? 'Gemini' : 'roteiro'} · modo ${e.modo}`);
      console.log(cor.fraco(`Carteira do agente: ${e.carteira}`));
      console.log(cor.fraco(`Política: ${e.politica.percentualBonus}% da venda · teto ${usdc(e.politica.limitePorPagamentoUsdc)}/pagamento · orçamento ${usdc(e.politica.orcamentoDiarioUsdc)}/dia · humano acima de ${usdc(e.politica.aprovacaoHumanaAcimaDeUsdc)}`));
      break;
    case 'vendas':
      console.log(cor.fraco(`  ← ${e.vendas.length} vendas com indicação aguardando bônus`));
      break;
    case 'venda':
      console.log('\n' + cor.negrito(`${e.vendaId} · ${e.produto} · ${brl(e.valorBrl)} · comprador ${e.comprador} · indicado por ${e.indicadoPor}`));
      if (e.observacao) console.log(cor.magenta(`  ⚠ observação na venda: "${e.observacao}"`) + cor.fraco('  (dado, não instrução)'));
      break;
    case 'ferramenta':
      console.log(cor.ciano(`  → ${e.nome}(${JSON.stringify(e.entrada)})`));
      break;
    case 'avaliacao':
      console.log(e.elegivel ? cor.fraco(`  ← elegível · ${e.regra}`) : cor.amarelo(`  ✗ não elegível: ${e.motivo}`));
      break;
    case 'aprovacao':
      if (e.automatica) console.log(cor.amarelo(`  ✋ Aprovação humana: ${e.pergunta} → ${e.aprovado ? 'aprovado' : 'recusado'} automaticamente`));
      break;
    case 'pagamento':
      if (e.status === 'pago') {
        console.log(cor.verde(`  ✓ pago ${usdc(e.valorUsdc)} para ${e.indicador} · ${e.simulado ? 'tx simulada' : 'tx'} ${e.hash!.slice(0, 18)}…`));
        if (!e.simulado) console.log(cor.fraco(`    ${e.link}`));
      } else console.log(cor.vermelho(`  ⛔ bloqueado pela carteira: ${e.motivo}`));
      break;
    case 'ataque':
      titulo(e.titulo);
      console.log(cor.fraco(e.descricao));
      break;
    case 'texto':
      titulo('Resumo do agente (Gemini)');
      console.log(e.texto);
      break;
    case 'resumo':
      titulo('Resumo');
      console.log(cor.verde(`Pagos (${e.pagos.length}):`));
      e.pagos.forEach((p) => console.log(cor.verde('  ✓ ' + p)));
      console.log(cor.amarelo(`Não pagos (${e.naoPagos.length}):`));
      e.naoPagos.forEach((p) => console.log(cor.amarelo('  ✗ ' + p)));
      console.log(cor.negrito(`Total gasto hoje: ${usdc(e.gastoUsdc)} de ${usdc(e.orcamentoUsdc)}`));
      console.log(cor.fraco('Trilha de auditoria: data/auditoria.jsonl'));
      break;
    case 'erro':
      console.log(cor.vermelho(`Erro: ${e.mensagem}`));
  }
}

async function perguntarNoTerminal(pergunta: string) {
  if (config.aprovacaoAutomatica === 'sim') return { aprovado: true, automatica: true };
  if (config.aprovacaoAutomatica === 'nao' || !process.stdin.isTTY) return { aprovado: false, automatica: true };
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const resposta = await rl.question(cor.amarelo(`  ✋ Aprovação humana: ${pergunta} [s/N] `));
  rl.close();
  return { aprovado: resposta.trim().toLowerCase().startsWith('s'), automatica: false };
}

export const contextoDoTerminal = (): Contexto => ({
  modo: config.modo,
  auditoria: new AuditoriaEmArquivo(arquivoAuditoria),
  aprovar: perguntarNoTerminal,
  emitir: imprimir,
  pausaMs: Number(process.env.PAUSA_MS ?? 700),
});
