import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { cor, titulo } from './terminal.js';

/** Cria a carteira do agente (Base Sepolia) e o arquivo .env. Rode uma vez. */
const arquivo = new URL('../.env', import.meta.url);

if (existsSync(arquivo) && readFileSync(arquivo, 'utf8').includes('AGENTE_CHAVE_PRIVADA=0x')) {
  const chave = readFileSync(arquivo, 'utf8').match(/AGENTE_CHAVE_PRIVADA=(0x[0-9a-fA-F]{64})/)?.[1] as `0x${string}`;
  console.log(cor.amarelo('.env já tem uma carteira. Endereço do agente: ') + privateKeyToAccount(chave).address);
  process.exit(0);
}

const chave = generatePrivateKey();
const conta = privateKeyToAccount(chave);
const modelo = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
writeFileSync(arquivo, modelo.replace('AGENTE_CHAVE_PRIVADA=', `AGENTE_CHAVE_PRIVADA=${chave}`));

titulo('Carteira do agente criada (rede de teste Base Sepolia)');
console.log(`Endereço: ${cor.negrito(conta.address)}`);
console.log(`
Próximos passos:
 1. Pegue USDC de teste: https://faucet.circle.com  (rede Base Sepolia, cole o endereço acima)
 2. Pegue ETH de teste para o gás: https://portal.cdp.coinbase.com/products/faucet  (Base Sepolia)
 3. No .env, mude MODO=testnet
 4. npm run saldo   → confira os saldos
 5. npm run demo    → roteiro de palco   |   npm run agente → agente com Gemini

${cor.vermelho('A chave privada ficou só no .env. Nunca use esta carteira com dinheiro real nem faça commit do .env.')}`);
