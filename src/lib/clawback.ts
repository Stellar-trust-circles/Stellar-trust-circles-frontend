/**
 * Clawback pre-flight checks.
 *
 * Soroban contracts can't read classic asset flags directly (see
 * contracts/trust_circle/src/clawback.rs), so before an admin submits
 * `configure_clawback`, the frontend verifies the settlement asset was
 * actually issued with `AUTH_CLAWBACK_ENABLED` — otherwise "clawback
 * protected" would be a claim the asset can't back up.
 */
import { Horizon } from '@stellar/stellar-sdk';

const horizonUrl = import.meta.env.VITE_STELLAR_NETWORK === 'mainnet'
  ? 'https://horizon.stellar.org'
  : 'https://horizon-testnet.stellar.org';

export interface ClawbackCheckResult {
  supported: boolean;
  issuerAccount: string;
  reason?: string;
}

/**
 * Checks whether `issuerAccount` has clawback enabled at the account level
 * (`AUTH_CLAWBACK_ENABLED` flag). Trustlines created after this flag is set
 * inherit clawback-ability automatically for that asset.
 */
export async function checkClawbackSupport(issuerAccount: string): Promise<ClawbackCheckResult> {
  const server = new Horizon.Server(horizonUrl);
  try {
    const account = await server.loadAccount(issuerAccount);
    const supported = Boolean(account.flags.auth_clawback_enabled);
    return {
      supported,
      issuerAccount,
      reason: supported
        ? undefined
        : 'Issuer account does not have AUTH_CLAWBACK_ENABLED set. Dispute resolution cannot use the clawback flag for this asset until the issuer sets it.',
    };
  } catch (err) {
    return {
      supported: false,
      issuerAccount,
      reason: `Could not load issuer account: ${(err as Error).message}`,
    };
  }
}
