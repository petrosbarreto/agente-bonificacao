import 'dotenv/config';

/**
 * Configuração do agente. Tudo que limita dinheiro vem daqui (ou do .env),
 * nunca do prompt: o modelo não consegue alterar estes valores.
 */
export const config = {
  /** "simulado" não toca a blockchain; "testnet" paga de verdade em USDC na Base Sepolia. */
  modo: (process.env.MODO ?? 'simulado') as 'simulado' | 'testnet',
  chavePrivada: process.env.AGENTE_CHAVE_PRIVADA as `0x${string}` | undefined,
  rpcUrl: process.env.RPC_URL ?? 'https://sepolia.base.org',
  /** USDC oficial da Circle na Base Sepolia (6 casas decimais). */
  usdc: '0x036CbD53842c5426634e7929541eC2318f3dCF7e' as const,
  explorador: 'https://sepolia.basescan.org/tx/',

  // Política de negócio
  percentualBonus: Number(process.env.PERCENTUAL_BONUS ?? 5),
  cotacaoUsdBrl: Number(process.env.COTACAO_USD_BRL ?? 5.5),

  // Limites (guardrails) impostos pela carteira
  limitePorPagamentoUsdc: Number(process.env.LIMITE_POR_PAGAMENTO_USDC ?? 3),
  orcamentoDiarioUsdc: Number(process.env.ORCAMENTO_DIARIO_USDC ?? 10),
  aprovacaoHumanaAcimaDeUsdc: Number(process.env.APROVACAO_HUMANA_ACIMA_USDC ?? 2),
  /** "sim" aprova tudo, "nao" recusa tudo; vazio pergunta no terminal. Útil para testes. */
  aprovacaoAutomatica: (process.env.APROVACAO_AUTOMATICA ?? '').toLowerCase(),

  // Modelo de linguagem (só para npm run agente)
  modelo: process.env.MODELO ?? 'gemini-3.5-flash',
};
