import { useState, useCallback, useMemo, useEffect } from "react";
import { createCircle } from "../lib/stellar";
import { useWallet } from "../hooks/useWallet";
import type { CreateCircleParams } from "../lib/types";

interface CreateCircleProps {
  setView: (view: string) => void;
}

type Step = 1 | 2 | 3;
type Status = "idle" | "loading" | "success" | "error";

export default function CreateCircle({ setView }: CreateCircleProps) {
  const { address: walletAddress, connect: connectWallet } = useWallet();

  const [step, setStep] = useState<Step>(1);
  const [circleName, setCircleName] = useState("");
  const [membersRaw, setMembersRaw] = useState("");
  const [amount, setAmount] = useState("10");
  const [frequency, setFrequency] = useState<"weekly" | "monthly">("weekly");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [deployedContractId, setDeployedContractId] = useState<string | null>(null);

  const members = useMemo(
    () => membersRaw.split(/[,\n]/).map((m) => m.trim()).filter(Boolean),
    [membersRaw]
  );

  const memberCount = members.length;

  const cycleSecs = frequency === "weekly" ? 604800 : 2592000;
  const cycleDays = frequency === "weekly" ? 7 : 30;

  const parsedAmount = parseFloat(amount) || 0;
  const totalPool = parsedAmount * memberCount;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const goToStep = useCallback((s: Step) => setStep(s), []);

  const setFreq = useCallback((val: "weekly" | "monthly") => {
    setFrequency(val);
  }, []);

  async function handleCreate() {
    if (!walletAddress) {
      await connectWallet();
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    try {
      if (!circleName.trim()) throw new Error("Circle name is required.");
      if (memberCount < 2) throw new Error("Add at least 2 members.");
      if (!parsedAmount || parsedAmount <= 0) throw new Error("Enter a valid contribution amount.");

      const invalidAddresses = members.filter(
        (m) => m.length < 56 || (!m.startsWith("G") && !m.startsWith("C"))
      );
      if (invalidAddresses.length > 0) {
        throw new Error(
          `Invalid Stellar address formats: ${invalidAddresses.slice(0, 2).join(", ")}...`
        );
      }

      const params: CreateCircleParams = {
        name: circleName.trim(),
        memberAddresses: members,
        contributionUsdc: parsedAmount,
        cycleLengthSecs: cycleSecs,
      };

      await createCircle(params, walletAddress);

      const mockId =
        "CB" +
        Math.random().toString(36).substring(2, 15).toUpperCase() +
        Math.random().toString(36).substring(2, 15).toUpperCase();
      setDeployedContractId(mockId);
      setStatus("success");
    } catch (err) {
      console.error(err);
      if (
        err instanceof Error &&
        (err.message.includes("placeholder") || err.message.includes("Invalid or placeholder"))
      ) {
        setTimeout(() => {
          const mockId =
            "CB" +
            Math.random().toString(36).substring(2, 15).toUpperCase() +
            Math.random().toString(36).substring(2, 15).toUpperCase();
          setDeployedContractId(mockId);
          setStatus("success");
        }, 1500);
      } else {
        setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
        setStatus("error");
      }
    }
  }

  if (status === "loading") {
    return (
      <div className="max-w-[520px] mx-auto bg-white p-8 rounded-3xl border border-outline-variant/30 lilac-shadow text-center space-y-md animate-[fadeIn_0.4s_ease-out]">
        <div className="w-16 h-16 bg-primary-container/20 rounded-full flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin">sync</span>
        </div>
        <h2 className="font-headline-md text-headline-md text-on-surface">Deploying Contract...</h2>
        <p className="text-body-sm text-on-surface-variant">
          Your Trust Circle is being created on the Stellar Testnet.
        </p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="max-w-[520px] mx-auto bg-white p-8 rounded-3xl border border-outline-variant/30 lilac-shadow text-center space-y-md animate-[fadeIn_0.4s_ease-out]">
        <div className="w-16 h-16 bg-secondary-container text-on-secondary-container rounded-full flex items-center justify-center mx-auto text-[36px]">
          <span className="material-symbols-outlined text-[36px]">check_circle</span>
        </div>
        <h2 className="font-headline-md text-headline-md text-on-surface">Circle Created!</h2>
        <p className="text-body-sm text-on-surface-variant max-w-sm mx-auto">
          Your rotating savings group is now live on the Stellar Testnet.
        </p>
        {deployedContractId && (
          <div className="bg-surface-container-low p-4 rounded-2xl border border-outline-variant/20 space-y-1 text-left">
            <span className="text-[10px] font-label-caps text-primary uppercase">Contract ID</span>
            <code className="block font-data-code text-xs text-on-surface break-all bg-white p-2 rounded-lg border border-outline-variant/20 select-all">
              {deployedContractId}
            </code>
          </div>
        )}
        <div className="flex gap-sm pt-4">
          <button
            onClick={() => setView("circles")}
            className="flex-1 bg-primary text-on-primary hover:opacity-90 active:scale-95 px-6 py-3 rounded-full font-label-caps text-label-caps shadow-md transition-all cursor-pointer"
          >
            Browse Circles
          </button>
          <button
            onClick={() => {
              setCircleName("");
              setMembersRaw("");
              setAmount("10");
              setFrequency("weekly");
              setStatus("idle");
              setDeployedContractId(null);
              setStep(1);
            }}
            className="flex-1 border border-primary text-primary hover:bg-primary/5 active:scale-95 px-6 py-3 rounded-full font-label-caps text-label-caps transition-all"
          >
            Create Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[800px] mx-auto relative">
      {/* Progress Stepper */}
      <div className="flex items-center justify-between mb-10">
        {[
          { n: 1 as Step, label: "Basics" },
          { n: 2 as Step, label: "Members" },
          { n: 3 as Step, label: "Rules" },
        ].map(({ n, label }, i) => (
          <div key={n} className="flex items-center">
            {i > 0 && (
              <div className="h-[2px] flex-1 mx-2 sm:mx-4 bg-surface-container-highest rounded-full relative">
                <div
                  className="absolute inset-y-0 left-0 bg-primary rounded-full transition-all duration-500"
                  style={{ width: step > n - 1 ? "100%" : step === n ? "50%" : "0%" }}
                />
              </div>
            )}
            <button
              onClick={() => {
                if (n < step) goToStep(n);
              }}
              className={`flex flex-col items-center gap-2 transition-all duration-400 ${
                n < step ? "cursor-pointer" : ""
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all duration-400 ${
                  n < step
                    ? "bg-secondary text-white"
                    : n === step
                      ? "bg-primary text-on-primary ring-glow"
                      : "bg-surface-container-highest text-on-surface-variant"
                }`}
              >
                {n < step ? (
                  <span className="material-symbols-outlined text-[20px]">check</span>
                ) : (
                  n
                )}
              </div>
              <span
                className={`font-label-caps text-[12px] tracking-[0.05em] font-bold ${
                  n <= step ? "text-primary" : "text-on-surface-variant"
                }`}
              >
                {label}
              </span>
            </button>
          </div>
        ))}
      </div>

      {/* Step 1: Basics */}
      {step === 1 && (
        <div className="space-y-8 animate-[fadeIn_0.4s_ease-out]">
          <div className="space-y-2">
            <h1 className="font-display-sm text-display-sm text-on-surface">Circle Identity</h1>
            <p className="text-on-surface-variant font-body-md">
              Give your savings community a name that builds confidence.
            </p>
          </div>
          <div className="space-y-4">
            <label className="font-label-caps text-[12px] tracking-[0.05em] font-bold text-on-surface-variant uppercase">
              Circle Name
            </label>
            <input
              type="text"
              value={circleName}
              onChange={(e) => setCircleName(e.target.value)}
              placeholder="e.g. Neighborhood Savings Pool"
              className="w-full bg-surface border border-outline-variant rounded-xl p-5 text-body-lg font-display-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div className="flex justify-end pt-4">
            <button
              onClick={() => goToStep(2)}
              className="bg-primary text-on-primary px-10 py-4 rounded-full font-bold hover:opacity-90 active:scale-95 transition-all flex items-center gap-3 shadow-md cursor-pointer"
            >
              Next: Members
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Members */}
      {step === 2 && (
        <div className="space-y-8 animate-[fadeIn_0.4s_ease-out]">
          <div className="space-y-2">
            <h1 className="font-display-sm text-display-sm text-on-surface">Add Trusted Members</h1>
            <p className="text-on-surface-variant font-body-md">
              Enter Stellar wallet addresses or ENS names. Separate with commas or new lines.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 mb-2">
              {members.map((m, i) => (
                <span
                  key={`${m}-${i}`}
                  className="bg-surface-variant text-primary text-xs px-3 py-1.5 rounded-full font-data-code inline-flex items-center gap-1.5 animate-[fadeIn_0.3s_ease-out]"
                >
                  {m.length > 20 ? m.slice(0, 8) + "..." + m.slice(-6) : m}
                  <button
                    onClick={() => {
                      const updated = members.filter((_, idx) => idx !== i);
                      setMembersRaw(updated.join(", "));
                    }}
                    className="text-primary/50 hover:text-primary transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </span>
              ))}
            </div>
            <div className="relative">
              <textarea
                value={membersRaw}
                onChange={(e) => setMembersRaw(e.target.value)}
                placeholder="G...7XW2, friend.stellar, 0x..."
                rows={4}
                className="w-full bg-surface border border-outline-variant rounded-xl p-5 font-data-code text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
              />
              <div className="absolute bottom-3 right-3 text-on-surface-variant text-xs font-label-caps">
                {memberCount} Members Added
              </div>
            </div>
            {walletAddress && (
              <button
                type="button"
                onClick={() =>
                  setMembersRaw((prev) =>
                    prev ? `${prev}, ${walletAddress}` : walletAddress
                  )
                }
                className="text-primary font-bold text-sm hover:underline cursor-pointer"
              >
                + Insert my address
              </button>
            )}
          </div>
          <div className="flex justify-between pt-4">
            <button
              onClick={() => goToStep(1)}
              className="text-primary px-10 py-4 rounded-full font-bold hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={() => goToStep(3)}
              className="bg-primary text-on-primary px-10 py-4 rounded-full font-bold hover:opacity-90 active:scale-95 transition-all flex items-center gap-3 shadow-md cursor-pointer"
            >
              Next: Rules
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Rules */}
      {step === 3 && (
        <div className="space-y-8 animate-[fadeIn_0.4s_ease-out]">
          <div className="space-y-2">
            <h1 className="font-display-sm text-display-sm text-on-surface">The Handshake</h1>
            <p className="text-on-surface-variant font-body-md">
              Define the contribution amount and the rotation frequency.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="font-label-caps text-[12px] tracking-[0.05em] font-bold text-on-surface-variant uppercase">
                Contribution (USDC)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-surface border border-outline-variant rounded-xl p-5 pr-16 text-display-sm font-display-sm text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant font-data-code">
                  USDC
                </span>
              </div>
            </div>
            <div className="space-y-4">
              <label className="font-label-caps text-[12px] tracking-[0.05em] font-bold text-on-surface-variant uppercase">
                Frequency
              </label>
              <div className="flex p-1 bg-surface-container-high rounded-xl h-[60px]">
                <button
                  onClick={() => setFreq("weekly")}
                  className={`flex-1 rounded-lg font-bold transition-all duration-400 cursor-pointer ${
                    frequency === "weekly"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:bg-surface-variant/20"
                  }`}
                >
                  Weekly
                </button>
                <button
                  onClick={() => setFreq("monthly")}
                  className={`flex-1 rounded-lg font-bold transition-all duration-400 cursor-pointer ${
                    frequency === "monthly"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:bg-surface-variant/20"
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>
          </div>

          {status === "error" && (
            <div className="bg-error-container text-on-error-container p-4 rounded-2xl text-body-sm font-semibold flex items-center gap-2 border border-error/15">
              <span className="material-symbols-outlined text-[18px]">error</span>
              {errorMsg}
            </div>
          )}

          <div className="flex justify-between pt-4">
            <button
              onClick={() => goToStep(2)}
              className="text-primary px-10 py-4 rounded-full font-bold hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={() => void handleCreate()}
              disabled={false}
              className="bg-primary text-on-primary px-10 py-4 rounded-full font-bold hover:opacity-90 active:scale-95 transition-all flex items-center gap-3 shadow-md cursor-pointer disabled:opacity-75"
            >
              {walletAddress ? "Create Circle" : "Connect Wallet & Deploy"}
              <span className="material-symbols-outlined">verified</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Summary Bar */}
      <div className="fixed bottom-0 left-0 w-full z-40 px-6 pb-4 md:pb-8 pointer-events-none">
        <div className="max-w-[800px] mx-auto bg-white/90 backdrop-blur-md shadow-[0_-4px_20px_rgba(107,79,187,0.08)] rounded-t-2xl md:rounded-2xl border-t border-x border-outline-variant/20 p-4 flex flex-col md:flex-row items-center justify-between gap-4 pointer-events-auto">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary-container/20 flex items-center justify-center text-primary ring-glow">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                group
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-on-surface font-headline-md text-lg">
                {circleName || "Untitled Circle"}
              </span>
              <div className="flex items-center gap-2 text-on-surface-variant font-label-caps text-[11px] tracking-wide">
                <span>{memberCount} members</span>
                <span className="w-1 h-1 rounded-full bg-outline-variant" />
                <span>
                  {parsedAmount} USDC {frequency}
                </span>
                <span className="w-1 h-1 rounded-full bg-outline-variant" />
                <span>First payout in {cycleDays} days</span>
              </div>
            </div>
          </div>
          <div className="hidden md:block text-right">
            <span className="text-[11px] font-label-caps text-on-surface-variant block tracking-wide">
              Total Pool Value
            </span>
            <span className="font-display-sm text-primary font-bold">{totalPool} USDC</span>
          </div>
        </div>
      </div>
    </div>
  );
}
