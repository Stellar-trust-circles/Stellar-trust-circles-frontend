/**
 * Reflector oracle client.
 *
 * Wraps reads against the deployed Reflector price feed contract so both
 * the multi-asset contribution flow (src/lib/multiAsset.ts) and the
 * NGN/GHS/KES denomination display (components/NGNDenomination.tsx) share
 * one source of truth for FX rates, instead of each screen quietly
 * assuming a stale or hardcoded number.
 */
import { rpc as SorobanRpc, Contract, scValToNative, nativeToScVal } from '@stellar/stellar-sdk';

const rpcUrl = import.meta.env.VITE_RPC_URL as string;
const REFLECTOR_CONTRACT_ID = import.meta.env.VITE_REFLECTOR_CONTRACT_ID as string;

export interface ReflectorQuote {
  /** Units of `to` per 1 unit of `from`. */
  rate: number;
  timestampSecs: number;
  stale: boolean;
}

const MAX_QUOTE_AGE_SECS = 300;

/**
 * Reads the latest Reflector price for `symbol` (e.g. "NGN", "GHS", "EURC")
 * quoted in USDC, matching the on-chain contract's `oracle.rs` logic
 * exactly so the frontend never shows a number the contract would reject.
 */
export async function getReflectorPrice(symbol: string): Promise<ReflectorQuote> {
  const server = new SorobanRpc.Server(rpcUrl);
  const contract = new Contract(REFLECTOR_CONTRACT_ID);

  const account = await server.getAccount(
    // Simulation-only call; any funded account works as the simulation source.
    import.meta.env.VITE_SIMULATION_ACCOUNT as string,
  );

  const tx = contract.call('lastprice', nativeToScVal(symbol, { type: 'symbol' }));
  const sim = await server.simulateTransaction(
    new (await import('@stellar/stellar-sdk')).TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: import.meta.env.VITE_STELLAR_NETWORK === 'mainnet'
        ? (await import('@stellar/stellar-sdk')).Networks.PUBLIC
        : (await import('@stellar/stellar-sdk')).Networks.TESTNET,
    })
      .addOperation(tx)
      .setTimeout(30)
      .build(),
  );

  if (SorobanRpc.Api.isSimulationError(sim)) {
    throw new Error(`Reflector simulation failed: ${sim.error}`);
  }

  const result = scValToNative(sim.result!.retval) as {
    price: bigint;
    decimals: number;
    timestamp: bigint;
  } | null;

  if (!result) {
    throw new Error(`No Reflector price available for ${symbol}`);
  }

  const rate = Number(result.price) / 10 ** result.decimals;
  const timestampSecs = Number(result.timestamp);
  const ageSecs = Math.floor(Date.now() / 1000) - timestampSecs;

  return { rate, timestampSecs, stale: ageSecs > MAX_QUOTE_AGE_SECS };
}

/** Convenience wrapper used by the multi-asset contribution builder. */
export async function getReflectorQuote(
  fromSymbol: string,
  toSymbol: string,
): Promise<ReflectorQuote> {
  if (fromSymbol === toSymbol) {
    return { rate: 1, timestampSecs: Math.floor(Date.now() / 1000), stale: false };
  }
  // USDC is Reflector's quote currency for all Trust Circles feeds, so a
  // cross rate (e.g. NGN -> EURC) is derived from two USDC-denominated
  // reads rather than assuming a direct feed exists.
  const fromQuote = await getReflectorPrice(fromSymbol);
  const toQuote = toSymbol === 'USDC' ? { rate: 1, timestampSecs: fromQuote.timestampSecs, stale: false } : await getReflectorPrice(toSymbol);
  return {
    rate: fromQuote.rate / toQuote.rate,
    timestampSecs: Math.min(fromQuote.timestampSecs, toQuote.timestampSecs),
    stale: fromQuote.stale || toQuote.stale,
  };
}
