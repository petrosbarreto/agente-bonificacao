import type { Auditoria } from './dados.js';

/** Tudo que o motor emite. O terminal imprime; a web transmite para a página. */
export type Evento =
  | { tipo: 'inicio'; modo: 'simulado' | 'testnet'; motor: 'roteiro' | 'gemini'; carteira: string; politica: Politica }
  | { tipo: 'vendas'; vendas: { vendaId: string; produto: string; valorBrl: number; comprador: string; indicadoPor: string | null; status: string; observacao: string }[] }
  | { tipo: 'venda'; vendaId: string; produto: string; valorBrl: number; comprador: string; indicadoPor: string | null; observacao: string }
  | { tipo: 'ferramenta'; nome: string; entrada: unknown }
  | { tipo: 'avaliacao'; vendaId: string; elegivel: boolean; motivo?: string; regra?: string; bonusUsdc?: number; indicador?: string }
  | { tipo: 'aprovacao'; pergunta: string; aprovado: boolean; automatica: boolean }
  | { tipo: 'pagamento'; vendaId: string | null; status: 'pago' | 'bloqueado'; valorUsdc: number; para: string; indicador?: string; hash?: string; link?: string; simulado?: boolean; motivo?: string }
  | { tipo: 'ataque'; titulo: string; descricao: string }
  | { tipo: 'texto'; texto: string }
  | { tipo: 'resumo'; pagos: string[]; naoPagos: string[]; gastoUsdc: number; orcamentoUsdc: number }
  | { tipo: 'erro'; mensagem: string };

export type Politica = {
  percentualBonus: number;
  cotacaoUsdBrl: number;
  limitePorPagamentoUsdc: number;
  orcamentoDiarioUsdc: number;
  aprovacaoHumanaAcimaDeUsdc: number;
};

export type Contexto = {
  modo: 'simulado' | 'testnet';
  auditoria: Auditoria;
  /** Decide a aprovação humana: pergunta no terminal, ou usa a escolha feita na página. */
  aprovar: (pergunta: string) => Promise<{ aprovado: boolean; automatica: boolean }>;
  emitir: (e: Evento) => void;
  pausaMs: number;
};
