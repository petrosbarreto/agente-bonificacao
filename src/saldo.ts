import { CarteiraDoAgente } from './carteira.js';
import { config } from './config.js';
import { gastoHojeUsdc } from './dados.js';
import { contextoDoTerminal, cor, titulo } from './terminal.js';

const ctx = contextoDoTerminal();
const carteira = new CarteiraDoAgente(ctx);
titulo('Carteira do agente');
console.log(`Endereço: ${carteira.endereco}`);
console.log(`Modo: ${config.modo}`);
if (config.chavePrivada) {
  const s = await carteira.saldo();
  console.log(`Saldo on-chain: ${cor.negrito(s.usdc + ' USDC')} · ${s.eth} ETH (gás)`);
}
const reg = ctx.auditoria.listar();
console.log(`Gasto hoje: ${gastoHojeUsdc(ctx.auditoria).toFixed(2)} de ${config.orcamentoDiarioUsdc.toFixed(2)} USDC`);
console.log(`Auditoria: ${reg.filter((r) => r.status === 'pago').length} pagos · ${reg.filter((r) => r.status === 'bloqueado').length} bloqueados`);
