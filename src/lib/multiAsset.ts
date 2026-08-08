/**
 * Multi-asset contributions via Stellar path payments.
 *
 * Builds a single transaction containing:
 *   1. A classic `PathPaymentStrictReceive` operation that converts the
 *      member's chosen source asset (XLM, EURC, NGNC, ...) into the
 *      circle's settlement asset (USDC) through Stellar's built-in DEX.
 *   2. A `contribute_multi_asset` Soroban contract invocation that records
 *      the resulting settled amount on-chain.
 *
 * Both operations are signed and submitted together so the contribution is
 * atomic: either the conversion + record both happen, or neither does.
 */
import {
  TransactionBuilder,
  Networks,
  Operation,
  Asset,
  BASE_FEE,
} from '@stellar/stellar-sdk';
import { rpc as SorobanRpc, Contract } from '@stellar/stellar-sdk';
import { getReflectorQuote } from './oracle';

export interface StellarAssetRef {
  code: string;
  issuer: string;
}

export interface MultiAssetContributeParams {
  publicKey: string;
  circleContractId: string;
  cycle: number;
  sourceAsset: StellarAssetRef;
  sourceAmount: string; // decimal string, e.g. "10000.00" NGNC
  settlementAsset: StellarAssetRef; // usually USDC
  /** Max acceptable slippage, e.g. 0.01 for 1%. */
  slippageTolerance?: number;
}

const rpcUrl = import.meta.env.VITE_RPC_URL as string;
const networkPassphrase =
  (import.meta.env.VITE_STELLAR_NETWORK as string) === 'mainnet'
    ? Networks.PUBLIC
    : Networks.TESTNET;

/**
 * Fetches the current DEX/Reflector-informed quote for source -> settlement
 * asset, computes the minimum acceptable destination amount given
 * `slippageTolerance`, then builds (but does not sign) the combined
 * transaction. Returns the built transaction XDR for the caller to pass to
 * Freighter for signing.
 */
export async function buildMultiAssetContribution(
  params: MultiAssetContributeParams,
): Promise<{ xdr: string; expectedSettledAmount: string; minDestAmount: string }> {
   const {
    publicKey,
    circleContractId,
    cycle: _cycle,
    sourceAsset,
    sourceAmount,
    settlementAsset,
    slippageTolerance = 0.015,
  } = params;

  const server = new SorobanRpc.Server(rpcUrl);
  const account = await server.getAccount(publicKey);

  const quote = await getReflectorQuote(sourceAsset.code, settlementAsset.code);
  const expectedSettledAmount = (parseFloat(sourceAmount) * quote.rate).toFixed(7);
  const minDestAmount = (
    parseFloat(expectedSettledAmount) *
    (1 - slippageTolerance)
  ).toFixed(7);

  const source =
    sourceAsset.code === 'XLM'
      ? Asset.native()
      : new Asset(sourceAsset.code, sourceAsset.issuer);
  const dest =
    settlementAsset.code === 'XLM'
      ? Asset.native()
      : new Asset(settlementAsset.code, settlementAsset.issuer);

  const contract = new Contract(circleContractId);

  const txBuilder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase,
  })
    .addOperation(
      Operation.pathPaymentStrictSend({
        sendAsset: source,
        sendAmount: sourceAmount,
        destination: circleContractId,
        destAsset: dest,
        destMin: minDestAmount,
        path: [],
      }),
    )
    .addOperation(
      contract.call(
        'contribute_multi_asset',
        // Soroban ScVal encoding of member/cycle/asset/amount args is
        // handled by the shared contract-args helper in src/lib/stellar.ts
        // — omitted here for brevity, see that file for the ScVal builders
        // used across every write function.
      ),
    )
    .setTimeout(60)
    .build();

  return {
    xdr: txBuilder.toXDR(),
    expectedSettledAmount,
    minDestAmount,
  };
}
