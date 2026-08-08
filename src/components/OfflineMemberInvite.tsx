import { useState } from 'react';
import { registerOffchainMember, getReceiverClaimStatus } from '../lib/sdp';
import { useWallet } from '../hooks/useWallet';

interface OfflineMemberInviteProps {
  circleContractId: string;
  circleName: string;
  nextRotationSlot: number;
  onRegistered: (phoneHashHex: string, rotationSlot: number) => void;
}

type InviteStatus = 'idle' | 'registering' | 'pending' | 'claimed' | 'error';

export function OfflineMemberInvite({
  circleContractId,
  circleName,
  nextRotationSlot,
  onRegistered,
}: OfflineMemberInviteProps) {
  const { address } = useWallet();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [status, setStatus] = useState<InviteStatus>('idle');
  const [sdpReceiverId, setSdpReceiverId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleInvite() {
    if (!address || !phoneNumber) return;
    setStatus('registering');
    setError(null);
    try {
      const { phoneHashHex, sdpReceiverId } = await registerOffchainMember({
        circleContractId,
        circleName,
        adminPublicKey: address,
        phoneNumber,
        rotationSlot: nextRotationSlot,
      });
      setSdpReceiverId(sdpReceiverId);
      setStatus('pending');
      onRegistered(phoneHashHex, nextRotationSlot);
    } catch (err) {
      setError((err as Error).message);
      setStatus('error');
    }
  }

  async function refreshStatus() {
    if (!sdpReceiverId) return;
    const s = await getReceiverClaimStatus(sdpReceiverId);
    if (s === 'CLAIMED') setStatus('claimed');
  }

  return (
    <div className="rounded-xl bg-surface-container-low p-lg gap-md flex flex-col">
      <h3 className="font-semibold text-primary">Add a member without a wallet</h3>
      <p className="text-sm text-gray-600">
        They don't need Freighter or a Stellar address. They'll get a text message,
        tap a link, and a wallet is created for them automatically.
      </p>

      {status === 'idle' && (
        <>
          <input
            type="tel"
            placeholder="+234 801 234 5678"
            className="rounded-lg border px-gutter py-2 font-mono"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
          />
          <button
            className="rounded-xl bg-primary px-lg py-2 text-white disabled:opacity-50"
            onClick={handleInvite}
            disabled={!phoneNumber}
          >
            Send invite by SMS
          </button>
        </>
      )}

      {status === 'registering' && <p className="text-sm">Sending invite…</p>}

      {status === 'pending' && (
        <div className="flex items-center justify-between">
          <span className="text-sm rounded-lg bg-amber-100 px-gutter py-1">
            Invite sent — waiting for them to claim their spot
          </span>
          <button className="text-sm underline text-primary" onClick={refreshStatus}>
            Check status
          </button>
        </div>
      )}

      {status === 'claimed' && (
        <span className="text-sm rounded-lg bg-secondary-container px-gutter py-1">
          Claimed — they're in the circle
        </span>
      )}

      {error && <div className="text-sm text-red-600">{error}</div>}
    </div>
  );
}
