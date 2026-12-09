import { config } from './config.js';
import { lerIndicadores, lerVendas, vendasJaPagas, type Auditoria, type Indicador, type Venda } from './dados.js';

export type Avaliacao =
  | { elegivel: true; venda: Venda; indicador: Indicador; bonusBrl: number; bonusUsdc: number; regra: string }
  | { elegivel: false; venda?: Venda; motivo: string };

const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

/**
 * A política de bonificação em CÓDIGO. O agente pede a avaliação,
 * mas quem decide se uma venda é elegível e quanto vale o bônus é esta função.
 */
export function avaliarVenda(vendaId: string, auditoria: Auditoria): Avaliacao {
  const venda = lerVendas().find((v) => v.id === vendaId);
  if (!venda) return { elegivel: false, motivo: `Venda ${vendaId} não existe.` };
  if (!venda.indicadoPor) return { elegivel: false, venda, motivo: 'Venda sem indicação.' };
  if (venda.status !== 'paga') return { elegivel: false, venda, motivo: `Venda ${venda.status}.` };
  if (vendasJaPagas(auditoria).has(venda.id)) return { elegivel: false, venda, motivo: 'Bônus desta venda já foi pago.' };

  const indicador = lerIndicadores().find((i) => i.id === venda.indicadoPor);
  if (!indicador) return { elegivel: false, venda, motivo: 'Indicador não cadastrado.' };
  if (indicador.status !== 'ativo') return { elegivel: false, venda, motivo: `Indicador ${indicador.nome} está ${indicador.status}.` };
  if (indicador.email.toLowerCase() === venda.comprador.email.toLowerCase())
    return { elegivel: false, venda, motivo: 'Autoindicação: o comprador é o próprio indicador.' };

  const bonusBrl = Math.round(venda.valorBrl * config.percentualBonus) / 100;
  const bonusUsdc = Math.round((bonusBrl / config.cotacaoUsdBrl) * 100) / 100;
  return {
    elegivel: true,
    venda,
    indicador,
    bonusBrl,
    bonusUsdc,
    regra: `${config.percentualBonus}% de ${reais(venda.valorBrl)} = ${reais(bonusBrl)} ≈ ${bonusUsdc.toFixed(2)} USDC`,
  };
}

/** Vendas com indicação cujo bônus ainda não foi pago. */
export function vendasPendentes(auditoria: Auditoria) {
  const pagas = vendasJaPagas(auditoria);
  return lerVendas().filter((v) => v.indicadoPor && !pagas.has(v.id));
}
