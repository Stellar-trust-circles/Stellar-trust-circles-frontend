/**
 * SEP-6 / SEP-24 anchor fiat on-ramp integration.
 *
 * Lets a member fund a contribution directly from a Nigerian bank account
 * (via Flutterwave/Paystack-backed anchors) or through MoneyGram, without
 * pre-holding USDC. Uses the standard SEP-24 interactive deposit flow:
 * the anchor hosts a webview where the member completes KYC/payment, and
 * USDC lands directly in their Freighter wallet when it settles.
 */
const HOME_DOMAINS: Record<string, string> = {
  moneygram: 'stellar.moneygram.com',
  cowrie: 'anchor.cowrie.exchange', // example Nigerian anchor; confirm current domain before shipping
};

export interface AnchorInfo {
  name: string;
  homeDomain: string;
  transferServerSep24: string;
  webAuthEndpoint: string;
  signingKey: string;
}

/** SEP-1 stellar.toml discovery for a given anchor. */
export async function discoverAnchor(anchorKey: keyof typeof HOME_DOMAINS): Promise<AnchorInfo> {
  const homeDomain = HOME_DOMAINS[anchorKey];
  const res = await fetch(`https://${homeDomain}/.well-known/stellar.toml`);
  if (!res.ok) throw new Error(`Could not fetch stellar.toml for ${homeDomain}`);
  const toml = await res.text();

  // Minimal TOML line-parser sufficient for the handful of keys SEP-1
  // defines; swap for a proper TOML parser (e.g. `smol-toml`) before
  // shipping to production.
  const get = (key: string) => {
    const m = toml.match(new RegExp(`^${key}\\s*=\\s*"(.+)"`, 'm'));
    return m?.[1] ?? '';
  };

  return {
    name: anchorKey,
    homeDomain,
    transferServerSep24: get('TRANSFER_SERVER_SEP0024'),
    webAuthEndpoint: get('WEB_AUTH_ENDPOINT'),
    signingKey: get('SIGNING_KEY'),
  };
}

export interface InitiateDepositParams {
  anchor: AnchorInfo;
  authToken: string; // SEP-10 JWT, obtained via web-auth flow before calling this
  assetCode: string; // "USDC"
  account: string; // member's Stellar public key
  amount?: string; // optional pre-filled NGN amount
}

/**
 * Kicks off a SEP-24 interactive deposit. Returns a URL to open in a
 * webview/new tab — the member completes bank-account linking and payment
 * there, on the anchor's own hosted, PCI-compliant UI. This app never
 * touches bank credentials or card numbers directly.
 */
export async function initiateDeposit(
  params: InitiateDepositParams,
): Promise<{ interactiveUrl: string; sep24TransactionId: string }> {
  const { anchor, authToken, assetCode, account, amount } = params;

  const res = await fetch(`${anchor.transferServerSep24}/transactions/deposit/interactive`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      asset_code: assetCode,
      account,
      ...(amount ? { amount } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`SEP-24 deposit initiation failed: ${res.status} ${await res.text()}`);
  }

  const body = await res.json();
  return { interactiveUrl: body.url, sep24TransactionId: body.id };
}

/** Polls transaction status until the deposit completes or fails. */
export async function pollDepositStatus(
  anchor: AnchorInfo,
  authToken: string,
  sep24TransactionId: string,
): Promise<'pending_user_transfer_start' | 'pending_anchor' | 'completed' | 'error'> {
  const res = await fetch(
    `${anchor.transferServerSep24}/transaction?id=${sep24TransactionId}`,
    { headers: { Authorization: `Bearer ${authToken}` } },
  );
  if (!res.ok) throw new Error(`SEP-24 status check failed: ${res.status}`);
  const body = await res.json();
  return body.transaction.status;
}
