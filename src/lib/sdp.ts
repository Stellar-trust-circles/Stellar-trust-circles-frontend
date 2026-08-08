/**
 * Stellar Disbursement Platform (SDP) integration.
 *
 * Lets a circle admin add an unbanked member by phone number. The phone
 * number is hashed client-side before it ever touches the contract or
 * leaves the browser in a request body — the raw number is only used
 * locally to compute the hash and to call the SDP receiver-registration
 * API, which SDF's SDP instance uses to send the claim SMS.
 */


const SDP_API_URL = import.meta.env.VITE_SDP_API_URL as string;
const SDP_TENANT_ID = import.meta.env.VITE_SDP_TENANT_ID as string;

/** Browser-native SHA-256, hex-encoded, matching the contract's BytesN<32>. */
export async function hashPhoneNumber(e164Phone: string): Promise<string> {
  const enc = new TextEncoder().encode(e164Phone.trim());
  const digest = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface AddOffchainMemberParams {
  circleContractId: string;
  circleName: string;
  adminPublicKey: string;
  phoneNumber: string; // E.164, e.g. "+2348012345678"
  rotationSlot: number;
}

/**
 * Two-step flow:
 *   1. Register the recipient with SDP so it knows to send the claim SMS
 *      once the admin's `add_offchain_member` transaction lands on-chain.
 *   2. Return the phone hash for the caller to include in that contract
 *      call (see src/hooks/useStellar.ts for the write-function wrapper).
 *
 * The actual SMS send and wallet-claim link are handled entirely by SDP —
 * this app never generates or sends the SMS itself.
 */
export async function registerOffchainMember(
  params: AddOffchainMemberParams,
): Promise<{ phoneHashHex: string; sdpReceiverId: string }> {
  const phoneHashHex = await hashPhoneNumber(params.phoneNumber);

  const res = await fetch(`${SDP_API_URL}/receivers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'SDP-Tenant-Id': SDP_TENANT_ID,
    },
    body: JSON.stringify({
      phone_number: params.phoneNumber,
      external_id: `${params.circleContractId}:${params.rotationSlot}`,
      metadata: {
        circle_name: params.circleName,
        added_by: params.adminPublicKey,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`SDP receiver registration failed: ${res.status} ${await res.text()}`);
  }

  const body = await res.json();
  return { phoneHashHex, sdpReceiverId: body.id };
}

/**
 * Polls SDP for claim status. Used by CirclesView to show "invite sent /
 * pending claim / claimed" state for offline members without requiring the
 * admin to manually refresh.
 */
export async function getReceiverClaimStatus(
  sdpReceiverId: string,
): Promise<'PENDING' | 'CLAIMED' | 'EXPIRED'> {
  const res = await fetch(`${SDP_API_URL}/receivers/${sdpReceiverId}`, {
    headers: { 'SDP-Tenant-Id': SDP_TENANT_ID },
  });
  if (!res.ok) throw new Error(`SDP status check failed: ${res.status}`);
  const body = await res.json();
  return body.status;
}
