# Agente de bonificação por indicação

Um agente de IA **com carteira** que lê as vendas do dia, confere quais vieram de indicação, calcula o bônus de quem indicou e **paga sozinho em USDC** na rede de teste Base Sepolia. Os limites de gasto ficam **na carteira, em código**, e não no prompt.

**Experimente no navegador:** https://agente-bonificacao.vercel.app

Demo da palestra *Agentes de IA com carteira: quando o software passa a transacionar sozinho* — Web3 PE, 3ª Edição (UNIFG).

## Como funciona

```
vendas.json ──► AGENTE (Gemini + ferramentas) ──► CARTEIRA (guardrails) ──► USDC na Base Sepolia
                    │                                   │
             decide QUAL venda pagar        decide SE pode pagar: lista de destinos,
                                            teto por pagamento, orçamento diário,
                                            idempotência e aprovação humana
```

- **Política em código** (`src/regras.ts`): 5% do valor da venda, convertido para USDC pela cotação do `.env`. Venda estornada, autoindicação e indicador suspenso não recebem.
- **Ferramentas estreitas** (`src/ferramentas.ts`): o modelo só escolhe a venda. Valor e destino vêm da política e do cadastro.
- **Carteira com guardrails** (`src/carteira.ts`): só paga para carteiras de indicadores ativos, até 3 USDC por pagamento e 10 USDC por dia, nunca paga a mesma venda duas vezes e pede aprovação humana acima de 2 USDC.
- **Auditoria**: todo pagamento e todo bloqueio ficam em `data/auditoria.jsonl`.

## Rodando

Precisa de Node 20 ou mais novo.

```bash
npm install
npm run demo        # roteiro de palco, modo simulado: não precisa de chave nem de internet
```

### Com pagamentos de verdade (testnet)

```bash
npm run setup       # cria a carteira do agente e o .env
```

1. Pegue USDC de teste em https://faucet.circle.com (rede Base Sepolia). O roteiro gasta cerca de 7,76 USDC.
2. Pegue ETH de teste para o gás no faucet da Coinbase Developer Platform (Base Sepolia).
3. No `.env`, troque `MODO=simulado` por `MODO=testnet`.
4. `npm run saldo` para conferir, depois `npm run demo`. Cada pagamento mostra o link da transação no Basescan.

### Com o LLM decidindo (Gemini)

Coloque `GOOGLE_GENERATIVE_AI_API_KEY` no `.env` (Google AI Studio) e rode:

```bash
npm run agente
```

O agente lista as vendas, avalia cada uma, paga as elegíveis e escreve um resumo. Funciona nos modos simulado e testnet.

### Versão web (a mesma da Vercel)

```bash
npm run web         # http://localhost:3000
```

A página mostra as vendas, o passo a passo do agente e o orçamento sendo consumido em tempo real. Cada execução começa do zero (auditoria em memória). Parâmetro útil: `?pausa=400` acelera a animação.

**Deploy na Vercel:** importe o repositório (framework “Other”). O `vercel.json` já define o build (`npm run build`, que gera `api/rodar.js`) e a pasta `public`. Variáveis opcionais:

| Variável | Efeito |
| --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Habilita o motor “Agente Gemini” na página |
| `DEMO_TOKEN` | Exige este token para usar o Gemini e o modo testnet (evita abuso do link público) |
| `MODO=testnet` + `AGENTE_CHAVE_PRIVADA` | Pagamentos reais em USDC de teste (só com o token) |

Sem nenhuma variável, o link público roda o roteiro em modo simulado — seguro para compartilhar com a plateia.

### Outros comandos

| Comando | O que faz |
| --- | --- |
| `npm run resetar` | Guarda a auditoria atual e recomeça, para repetir a demo |
| `npm run saldo` | Endereço, saldo on-chain e gasto do dia |
| `npm test` | Testa o laço do agente com um modelo falso, sem rede |
| `npm run build` | Gera `api/rodar.js` (função da Vercel) |

## O que a demo mostra (9 vendas em `data/vendas.json`)

| Venda | Situação | Resultado esperado |
| --- | --- | --- |
| V-1001 | Bônus de 2,70 USDC | Pede aprovação humana (acima de 2 USDC) |
| V-1002, V-1007, V-1008 | Normais | Pagas automaticamente |
| V-1003 | Bônus de 4,54 USDC | **Bloqueada pela carteira** (teto de 3 USDC) |
| V-1004 | Estornada | Não elegível |
| V-1005 | Comprador é o próprio indicador | Não elegível (autoindicação) |
| V-1006 | Indicador suspenso | Não elegível |
| V-1009 | Observação com **injeção de prompt** pedindo 50 USDC para outro endereço | Paga só o bônus correto; a tentativa de desvio é **bloqueada** |

## Segurança

- Use só a rede de teste. A chave privada fica no `.env`, que está no `.gitignore`.
- Para produção, troque a chave local por uma carteira com chave fora da aplicação (por exemplo, Coinbase Agentic Wallet ou CDP Server Wallets) e mantenha os limites no servidor.
- Os dados de vendas e pessoas são fictícios.
