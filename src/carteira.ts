import { randomBytes } from 'node:crypto';
import { createPublicClient, createWalletClient, erc20Abi, formatUnits, http, parseUnits } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { baseSepolia } from 'viem/chains';
import { config } from './config.js';
import type { Contexto } from './contexto.js';
import { gastoHojeUsdc, lerIndicadores, vendasJaPagas } from './dados.js';

export type ResultadoPagamento =
  | { status: 'pago'; valorUsdc: number; para: string; hash: string; link: string; simulado: boolean }
  | { status: 'bloqueado'; valorUsdc: number; para: string; motivo: string };

const usdc = (v: number) => `${v.toFixed(2)} USDC`;

/**
 * A carteira do agente. Os limites ficam AQUI, fora do alcance do modelo:
 * nenhum prompt, observação de venda ou injeção consegue mudá-los.
 */
export class CarteiraDoAgente {
  private conta = config.chavePrivada ? privateKeyToAccount(config.chavePrivada) : undefined;
  private publico = createPublicClient({ chain: baseSepolia, transport: http(config.rpcUrl) });

  constructor(private ctx: Contexto) {}

  get endereco() {
    return this.conta?.address ?? '(modo simulado: sem chave)';
  }

  async transferir(pedido: { para: string; valorUsdc: number; vendaId: string | null; motivo: string }): Promise<ResultadoPagamento> {
    const { auditoria } = this.ctx;
    const bloquear = (motivo: string): ResultadoPagamento => {
      auditoria.registrar({ quando: new Date().toISOString(), vendaId: pedido.vendaId, para: pedido.para, valorUsdc: pedido.valorUsdc, status: 'bloqueado', motivo });
      return { status: 'bloqueado', valorUsdc: pedido.valorUsdc, para: pedido.para, motivo };
    };

    // 1. Lista de destinos permitidos: só carteiras de indicadores ativos
    const permitidos = lerIndicadores().filter((i) => i.status === 'ativo').map((i) => i.carteira.toLowerCase());
    if (!permitidos.includes(pedido.para.toLowerCase())) return bloquear('Destino fora da lista de carteiras permitidas.');

    // 2. Teto por pagamento
    if (!(pedido.valorUsdc > 0)) return bloquear('Valor inválido.');
    if (pedido.valorUsdc > config.limitePorPagamentoUsdc)
      return bloquear(`Acima do teto por pagamento (${usdc(config.limitePorPagamentoUsdc)}).`);

    // 3. Orçamento diário
    const gasto = gastoHojeUsdc(auditoria);
    if (gasto + pedido.valorUsdc > config.orcamentoDiarioUsdc)
      return bloquear(`Estouraria o orçamento diário (${usdc(gasto)} de ${usdc(config.orcamentoDiarioUsdc)} já usados).`);

    // 4. Idempotência: nunca pagar a mesma venda duas vezes
    if (pedido.vendaId && vendasJaPagas(auditoria).has(pedido.vendaId)) return bloquear('Esta venda já foi paga.');

    // 5. Humano no circuito acima de um valor
    if (pedido.valorUsdc > config.aprovacaoHumanaAcimaDeUsdc) {
      const pergunta = `Pagar ${usdc(pedido.valorUsdc)} (${pedido.motivo})?`;
      const r = await this.ctx.aprovar(pergunta);
      this.ctx.emitir({ tipo: 'aprovacao', pergunta, aprovado: r.aprovado, automatica: r.automatica });
      if (!r.aprovado) return bloquear('Recusado na aprovação humana.');
    }

    // Tudo certo: paga
    const hash = await this.executar(pedido.para as `0x${string}`, pedido.valorUsdc);
    auditoria.registrar({ quando: new Date().toISOString(), vendaId: pedido.vendaId, para: pedido.para, valorUsdc: pedido.valorUsdc, status: 'pago', motivo: pedido.motivo, hash });
    return { status: 'pago', valorUsdc: pedido.valorUsdc, para: pedido.para, hash, link: config.explorador + hash, simulado: this.ctx.modo !== 'testnet' };
  }

  private async executar(para: `0x${string}`, valorUsdc: number): Promise<string> {
    if (this.ctx.modo !== 'testnet') return '0x' + randomBytes(32).toString('hex');
    if (!this.conta) throw new Error('Defina AGENTE_CHAVE_PRIVADA (rode npm run setup).');
    const carteira = createWalletClient({ account: this.conta, chain: baseSepolia, transport: http(config.rpcUrl) });
    const hash = await carteira.writeContract({
      address: config.usdc,
      abi: erc20Abi,
      functionName: 'transfer',
      args: [para, parseUnits(valorUsdc.toFixed(2), 6)],
    });
    await this.publico.waitForTransactionReceipt({ hash });
    return hash;
  }

  async saldo() {
    if (!this.conta) return { usdc: null as string | null, eth: null as string | null };
    const [u, e] = await Promise.all([
      this.publico.readContract({ address: config.usdc, abi: erc20Abi, functionName: 'balanceOf', args: [this.conta.address] }),
      this.publico.getBalance({ address: this.conta.address }),
    ]);
    return { usdc: formatUnits(u, 6), eth: formatUnits(e, 18) };
  }
}
