import { useEffect, useState } from 'react';
import { checkClawbackSupport } from '../lib/clawback';

interface ClawbackSettingsProps {
  settlementAssetIssuer: string;
  onConfigured: (enabled: boolean, authorityAddress: string | null) => void;
}

export function ClawbackSettings({ settlementAssetIssuer, onConfigured }: ClawbackSettingsProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [authority, setAuthority] = useState('');

  useEffect(() => {
    checkClawbackSupport(settlementAssetIssuer).then((result) => {
      setSupported(result.supported);
      setReason(result.reason ?? null);
    });
  }, [settlementAssetIssuer]);

  useEffect(() => {
    onConfigured(enabled && supported === true, enabled ? authority || null : null);
  }, [enabled, authority, supported]);

  return (
    <div className="rounded-xl bg-surface-container-low p-lg gap-md flex flex-col">
      <h3 className="font-semibold text-primary">Dispute resolution</h3>

      {supported === null && <p className="text-sm text-gray-600">Checking asset configuration…</p>}

      {supported === false && (
        <p className="text-sm text-amber-700">
          Clawback-based dispute resolution isn't available for this circle's settlement
          asset yet. {reason}
        </p>
      )}

      {supported === true && (
        <>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            Enable protocol-level clawback for this circle
          </label>

          <p className="text-sm text-gray-600">
            If enabled, a designated dispute authority can recover misappropriated funds
            directly through Stellar's clawback mechanism — enforced by the network, not
            just this app's code.
          </p>

          {enabled && (
            <input
              type="text"
              placeholder="Dispute authority Stellar address (G...)"
              className="rounded-lg border px-gutter py-2 font-mono"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
            />
          )}
        </>
      )}
    </div>
  );
}
