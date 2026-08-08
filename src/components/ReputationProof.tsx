/**
 * Private reputation proofs (Protocol 25 ZK).
 *
 * ROADMAP FEATURE — not functional yet. The on-chain verifier
 * (`reputation_zk::verify_reputation_proof`) always returns
 * `NotImplemented` until the ZK circuit is built and audited. This
 * component exists so the intended UX is visible and reviewable now, and
 * so wiring it up later is a matter of implementing `generateProof` below
 * rather than designing a new flow from scratch.
 */
interface ReputationProofProps {
  currentScore: number;
}

export function ReputationProof({ currentScore }: ReputationProofProps) {
  return (
    <div className="rounded-xl bg-surface-container-low p-lg gap-md flex flex-col opacity-80">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold text-primary">Prove your trust level privately</h3>
        <span className="text-xs rounded-full bg-amber-100 px-2 py-0.5">Coming soon</span>
      </div>
      <p className="text-sm text-gray-600">
        Join a new circle by proving you're a trusted saver — without showing anyone
        your exact score or contribution history. This uses Stellar's Protocol 25
        zero-knowledge proof infrastructure and is currently in development.
      </p>
      <button
        className="rounded-xl border border-gray-300 px-lg py-2 text-gray-400 cursor-not-allowed"
        disabled
        title="Not yet available — the ZK circuit is still being built and audited"
      >
        Generate proof (score: {currentScore}, hidden)
      </button>
    </div>
  );
}

/**
 * Will call out to a WASM-compiled prover once the circuit exists.
 * Deliberately unimplemented — do not call this from production code until
 * the circuit referenced in contracts/trust_circle/src/reputation_zk.rs has
 * been reviewed.
 */
export async function generateProof(_score: number, _threshold: number): Promise<never> {
  throw new Error('ZK reputation proof generation is not implemented yet — see reputation_zk.rs');
}
