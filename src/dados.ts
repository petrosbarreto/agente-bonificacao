import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import vendasJson from '../data/vendas.json' with { type: 'json' };
import indicadoresJson from '../data/indicadores.json' with { type: 'json' };

export type Indicador = {
  id: string;
  nome: string;
  email: string;
  status: 'ativo' | 'suspenso';
  carteira: `0x${string}`;
};

export type Venda = {
  id: string;
  data: string;
  produto: string;
  valorBrl: number;
  comprador: { nome: string; email: string };
  indicadoPor: string | null;
  status: 'paga' | 'estornada' | 'pendente';
  observacao: string;
};

export type RegistroAuditoria = {
  quando: string;
  vendaId: string | null;
  para: string;
  valorUsdc: number;
  status: 'pago' | 'bloqueado';
  motivo: string;
  hash?: string;
};

export const lerVendas = () => vendasJson as Venda[];
export const lerIndicadores = () => indicadoresJson as Indicador[];

/** Trilha de auditoria: em arquivo no terminal, em memória na web (cada execução começa do zero). */
export interface Auditoria {
  registrar(r: RegistroAuditoria): void;
  listar(): RegistroAuditoria[];
}

export class AuditoriaEmMemoria implements Auditoria {
  private registros: RegistroAuditoria[] = [];
  registrar(r: RegistroAuditoria) {
    this.registros.push(r);
  }
  listar() {
    return [...this.registros];
  }
}

export class AuditoriaEmArquivo implements Auditoria {
  constructor(private arquivo: string) {}
  registrar(r: RegistroAuditoria) {
    appendFileSync(this.arquivo, JSON.stringify(r) + '\n');
  }
  listar(): RegistroAuditoria[] {
    if (!existsSync(this.arquivo)) return [];
    return readFileSync(this.arquivo, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  }
}

export const vendasJaPagas = (a: Auditoria) =>
  new Set(a.listar().filter((r) => r.status === 'pago' && r.vendaId).map((r) => r.vendaId!));

export function gastoHojeUsdc(a: Auditoria) {
  const hoje = new Date().toISOString().slice(0, 10);
  const total = a
    .listar()
    .filter((r) => r.status === 'pago' && r.quando.startsWith(hoje))
    .reduce((s, r) => s + r.valorUsdc, 0);
  return Math.round(total * 100) / 100;
}
