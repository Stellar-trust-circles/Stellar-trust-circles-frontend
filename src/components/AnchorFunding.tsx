import { useState } from 'react';
import { discoverAnchor, initiateDeposit, pollDepositStatus, type AnchorInfo } from '../lib/anchor';
import { useWallet } from '../hooks/useWallet';

interface AnchorFundingProps {
  amountHint?: string;
  onCompleted: () => void;
}

const ANCHORS = [
  { key: 'moneygram' as const, label: 'MoneyGram — cash or bank transfer' },
  { key: 'cowrie' as const, label: 'Cowrie — Nigerian bank transfer (Opay, Kuda, GTBank...)' },
];

export function AnchorFunding({ amountHint, onCompleted }: AnchorFundingProps) {
  const { address } = useWallet();
  const [selected, setSelected] = useState<(typeof ANCHORS)[number]['key'] | null>(null);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'in_progress' | 'completed' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [interactiveUrl, setInteractiveUrl] = useState<string | null>(null);

  async function handleStart(anchorKey: (typeof ANCHORS)[number]['key']) {
    if (!address) return;
    setSelected(anchorKey);
    setStatus('connecting');
    setError(null);
    try {
      const anchor: AnchorInfo = await discoverAnchor(anchorKey);

      // SEP-10 web-auth challenge/sign/submit happens in useWallet's
      // signAuthChallenge helper — abbreviated here; see
      // src/hooks/useWallet.ts for the full SEP-10 flow shared across
      // anchor integrations.
      const authToken = await requestSep10Token(anchor, address);

      const { interactiveUrl, sep24TransactionId } = await initiateDeposit({
        anchor,
        authToken,
        assetCode: 'USDC',
        account: address,
        amount: amountHint,
      });

      setInteractiveUrl(interactiveUrl);
      setStatus('in_progress');

      const poll = setInterval(async () => {
        const txStatus = await pollDepositStatus(anchor, authToken, sep24TransactionId);
        if (txStatus === 'completed') {
          clearInterval(poll);
          setStatus('completed');
          onCompleted();
        }
      }, 5000);
    } catch (err) {
      setError((err as Error).message);
      setStatus('error');
    }
  }

  return (
    <div className="rounded-xl bg-surface-container-low p-lg gap-md flex flex-col">
      <h3 className="font-semibold text-primary">Fund from your bank account</h3>
      <p className="text-sm text-gray-600">
        No USDC yet? Pay in directly from your bank or mobile money — Stellar's anchor
        network handles the conversion.
      </p>

      {status === 'idle' && (
        <div className="flex flex-col gap-2">
          {ANCHORS.map((a) => (
            <button
              key={a.key}
              className="rounded-xl border border-primary px-lg py-2 text-left text-primary"
              onClick={() => handleStart(a.key)}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}

      {status === 'connecting' && <p className="text-sm">Connecting to {selected}…</p>}

      {status === 'in_progress' && interactiveUrl && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">Complete your payment in the window below.</p>
          <a
            href={interactiveUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-primary px-lg py-2 text-center text-white"
          >
            Open payment window
          </a>
        </div>
      )}

      {status === 'completed' && (
        <span className="text-sm rounded-lg bg-secondary-container px-gutter py-1">
          Funds received — ready to contribute
        </span>
      )}

      {error && <div className="text-sm text-red-600">{error}</div>}
    </div>
  );
}

/**
 * Placeholder SEP-10 token request — implement against the anchor's
 * `WEB_AUTH_ENDPOINT` using Freighter to sign the challenge transaction.
 * Kept as a separate async function so it's swappable per-anchor without
 * touching the deposit flow above.
 */
async function requestSep10Token(_anchor: AnchorInfo, _publicKey: string): Promise<string> {
  throw new Error('SEP-10 web-auth flow not yet implemented — see src/hooks/useWallet.ts');
}
