import { useState, useEffect } from 'react';
import { buildMultiAssetContribution, type StellarAssetRef } from '../lib/multiAsset';
import { useWallet } from '../hooks/useWallet';

const SUPPORTED_ASSETS: StellarAssetRef[] = [
  { code: 'USDC', issuer: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5' },
  { code: 'EURC', issuer: 'GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP2' },
  { code: 'NGNC', issuer: 'GAEBUAA3W3H2A2N4FXY24YOMZUKTUSNKRJTAPQL6DKZKZTQNAZ5PT4YC' }, // confirm current issuer before shipping
  { code: 'XLM', issuer: '' },
];

interface MultiAssetContributionProps {
  circleContractId: string;
  cycle: number;
  settlementAsset: StellarAssetRef;
  requiredSettlementAmount: string;
  onSubmitted: (xdr: string) => void;
}

export function MultiAssetContribution({
  circleContractId,
  cycle,
  settlementAsset,
  requiredSettlementAmount,
  onSubmitted,
}: MultiAssetContributionProps) {
  const { address } = useWallet();
  const [sourceAsset, setSourceAsset] = useState<StellarAssetRef>(SUPPORTED_ASSETS[0]);
  const [sourceAmount, setSourceAmount] = useState('');
  const [preview, setPreview] = useState<{ expected: string; min: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPreview(null);
  }, [sourceAsset, sourceAmount]);

  async function handlePreview() {
    if (!address || !sourceAmount) return;
    setLoading(true);
    setError(null);
    try {
      const result = await buildMultiAssetContribution({
        publicKey: address,
        circleContractId,
        cycle,
        sourceAsset,
        sourceAmount,
        settlementAsset,
      });
      setPreview({ expected: result.expectedSettledAmount, min: result.minDestAmount });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!address || !sourceAmount) return;
    setLoading(true);
    setError(null);
    try {
      const result = await buildMultiAssetContribution({
        publicKey: address,
        circleContractId,
        cycle,
        sourceAsset,
        sourceAmount,
        settlementAsset,
      });
      onSubmitted(result.xdr);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface-container-low p-lg gap-md flex flex-col">
      <h3 className="font-semibold text-primary">Contribute in your asset</h3>
      <p className="text-sm text-gray-600">
        This cycle needs {requiredSettlementAmount} {settlementAsset.code}. Pay in
        whatever you're holding — Stellar converts it for you.
      </p>

      <div className="flex gap-md">
        <select
          className="rounded-lg border px-gutter py-2"
          value={sourceAsset.code}
          onChange={(e) => {
            const asset = SUPPORTED_ASSETS.find((a) => a.code === e.target.value);
            if (asset) setSourceAsset(asset);
          }}
        >
          {SUPPORTED_ASSETS.map((a) => (
            <option key={a.code} value={a.code}>
              {a.code}
            </option>
          ))}
        </select>
        <input
          type="number"
          className="flex-1 rounded-lg border px-gutter py-2 font-mono"
          placeholder={`Amount in ${sourceAsset.code}`}
          value={sourceAmount}
          onChange={(e) => setSourceAmount(e.target.value)}
        />
      </div>

      {preview && (
        <div className="text-sm rounded-lg bg-secondary-container px-gutter py-2">
          ≈ {preview.expected} {settlementAsset.code} settled (min accepted: {preview.min})
        </div>
      )}

      {error && <div className="text-sm text-red-600">{error}</div>}

      <div className="flex gap-md">
        <button
          className="rounded-xl border border-primary px-lg py-2 text-primary disabled:opacity-50"
          onClick={handlePreview}
          disabled={loading || !sourceAmount}
        >
          Preview conversion
        </button>
        <button
          className="rounded-xl bg-primary px-lg py-2 text-white disabled:opacity-50"
          onClick={handleConfirm}
          disabled={loading || !sourceAmount}
        >
          Contribute
        </button>
      </div>
    </div>
  );
}
