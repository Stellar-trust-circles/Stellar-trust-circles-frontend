# Trust Circles — Frontend

**React + TypeScript web interface for the Stellar Trust Circles platform**

*A mobile-first UI for decentralized rotating savings groups on Stellar*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Built on Stellar](https://img.shields.io/badge/Built%20on-Stellar-7C3AED)](https://stellar.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-18.3-61DAFB)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.3-646CFF)](https://vite.dev)

---

## What this is

The Trust Circles frontend is a browser-based application that lets users
create and participate in decentralized rotating savings groups. It
connects to the Trust Circle Soroban smart contract deployed on Stellar via
the Freighter wallet browser extension — no private keys are ever handled
by the app.

The interface is designed for users with no prior blockchain experience.
Every interaction is expressed in plain language: no raw addresses shown
unnecessarily, no crypto jargon, no unexplained technical states.

**New addition:** six new integrations turn Trust Circles from "a
savings app that uses Stellar" into something that genuinely could not be
rebuilt on another chain — multi-asset contributions, wallet-free
onboarding, local-currency pricing, direct bank funding, protocol-level
dispute resolution, and (on the roadmap) private reputation proofs. See
[New Features](#new-features) below.......

---

## Tech Stack

| Tool                       | Version   | Purpose                                                |
| --------------------------- | ----------- | -------------------------------------------------------- |
| React                       | 18.3      | UI framework                                            |
| TypeScript                  | 5.4       | Type safety across all contract interactions              |
| Vite                        | 5.3       | Dev server and production bundler                        |
| Tailwind CSS                | 3.4       | Utility-first styling                                     |
| Stellar JS SDK              | 12.0      | Contract invocation, transaction building, Soroban RPC, path payments, Horizon reads |
| Freighter API               | 2.0       | Browser wallet connection and transaction signing          |
| React Router DOM            | 6.23      | Client-side navigation                                     |
| ESLint + TypeScript ESLint  | 9.x / 8.x | Code linting                                                |

---

## New Features

| # | Feature | What it uses | Files |
|---|---------|---------------|-------|
| 1 | Multi-asset contributions | `PathPaymentStrictReceive` + Stellar's built-in DEX | [`src/lib/multiAsset.ts`](./src/lib/multiAsset.ts), [`src/components/MultiAssetContribution.tsx`](./src/components/MultiAssetContribution.tsx) |
| 2 | Wallet-free member onboarding | Stellar Disbursement Platform (SDP) | [`src/lib/sdp.ts`](./src/lib/sdp.ts), [`src/components/OfflineMemberInvite.tsx`](./src/components/OfflineMemberInvite.tsx) |
| 3 | NGN/GHS/KES-denominated circles | Reflector oracle network | [`src/lib/oracle.ts`](./src/lib/oracle.ts), [`src/components/NGNDenomination.tsx`](./src/components/NGNDenomination.tsx) |
| 4 | Fiat on-ramp | SEP-6 / SEP-24 anchor protocol (MoneyGram, Cowrie) | [`src/lib/anchor.ts`](./src/lib/anchor.ts), [`src/components/AnchorFunding.tsx`](./src/components/AnchorFunding.tsx) |
| 5 | Protocol-level dispute resolution | Native asset clawback flag | [`src/lib/clawback.ts`](./src/lib/clawback.ts), [`src/components/ClawbackSettings.tsx`](./src/components/ClawbackSettings.tsx) |
| 6 | Private reputation proofs | Protocol 25 ZK / BLS12-381 | [`src/components/ReputationProof.tsx`](./src/components/ReputationProof.tsx) — **UI scaffolded, proof generation not implemented** |

### Required environment variables (new features)

Add these to `.env` alongside the existing three:

```
VITE_REFLECTOR_CONTRACT_ID=       # Reflector oracle contract on the target network
VITE_SIMULATION_ACCOUNT=          # any funded account, used only for read-only Reflector simulation
VITE_SDP_API_URL=                 # your Stellar Disbursement Platform instance base URL
VITE_SDP_TENANT_ID=               # SDP tenant identifier for this deployment
```

---

## Repository Structure

```
Stellar-trust-circles-frontend/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   └── hero.png
│   ├── components/
│   │   ├── CallToAction.tsx
│   │   ├── CirclesView.tsx
│   │   ├── ContentSections.tsx
│   │   ├── CreateCircle.tsx
│   │   ├── Footer.tsx
│   │   ├── HeroSection.tsx
│   │   ├── HomeDashboard.tsx
│   │   ├── HomePage.tsx
│   │   ├── MobileNavbar.tsx
│   │   ├── Navbar.tsx
│   │   ├── ProfileView.tsx
│   │   ├── WalletView.tsx
│   │   ├── MultiAssetContribution.tsx    # feature 1
│   │   ├── OfflineMemberInvite.tsx       # feature 2
│   │   ├── NGNDenomination.tsx           # feature 3
│   │   ├── AnchorFunding.tsx             # feature 4
│   │   ├── ClawbackSettings.tsx          # feature 5
│   │   └── ReputationProof.tsx           # feature 6 (roadmap)
│   ├── hooks/
│   │   ├── useStellar.ts
│   │   └── useWallet.ts
│   ├── lib/
│   │   ├── stellar.ts
│   │   ├── types.ts
│   │   ├── multiAsset.ts                 # feature 1
│   │   ├── sdp.ts                        # feature 2
│   │   ├── oracle.ts                     # feature 3
│   │   ├── anchor.ts                     # feature 4
│   │   └── clawback.ts                   # feature 5
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## Pages and Views

| View          | Route            | Component        | Description                                                                     |
| ------------- | ----------------- | ------------------ | ------------------------------------------------------------------------------- |
| Landing       | `/`              | `HomePage`        | Shown to unauthenticated visitors                                                |
| Dashboard     | `/` (connected)  | `HomeDashboard`   | Main hub — the user's active circles                                            |
| My Circles    | `/circles`       | `CirclesView`     | Full list of circles the connected wallet belongs to                            |
| Create Circle | `/create`        | `CreateCircle`    | Form to create a new savings circle, now including asset, denomination, and clawback options |
| Wallet        | `/wallet`        | `WalletView`      | Connected wallet address, network info, disconnect                              |
| Profile       | `/profile`       | `ProfileView`     | On-chain reputation score, tier, contribution history, and the private-proof prompt |

The new `AnchorFunding` and `MultiAssetContribution` components are
intended to be embedded inside `CirclesView`'s contribution flow, and
`OfflineMemberInvite` and `ClawbackSettings` inside `CreateCircle`.

---

## Type System

`src/lib/types.ts` mirrors every Soroban contract struct so TypeScript
catches mismatches between the frontend and the on-chain contract at
compile time. New additions:

```typescript
interface AssetContribution {
  member: string;
  cycle: number;
  sourceAsset: string;
  sourceAmount: string;
  settledAmount: string;
}

type Denomination = 'Usdc' | 'Ngn' | 'Ghs' | 'Kes';

interface OffchainMember {
  phoneHash: string;
  addedBy: string;
  rotationSlot: number;
  claimed: boolean;
  claimedAddress: string | null;
}
```

---

## Contract Integration

All contract interactions are centralized in `src/lib/stellar.ts`. New
write functions follow the same simulate → sign → submit → poll pattern:

| Function                     | Contract call             | Description                                                     |
| ------------------------------ | ---------------------------- | -------------------------------------------------------------------- |
| `contributeMultiAsset(params)` | `contribute_multi_asset`    | Submits a path-payment-backed contribution in any supported asset  |
| `addOffchainMember(params)`    | `add_offchain_member`       | Admin registers an unbanked member by phone hash                    |
| `claimMembership(params)`      | `claim_membership`          | New member claims their SDP-issued wallet                            |
| `configureClawback(params)`    | `configure_clawback`        | Admin sets the dispute authority for the circle's settlement asset  |
| `raiseDispute(params)`         | `raise_dispute`             | Authority raises a dispute against a member's contribution           |

### New feature flow diagrams

```
Multi-asset contribution:
  Pick source asset + amount
      ↓
  Fetch Reflector quote (src/lib/oracle.ts)
      ↓
  Build combined tx: PathPaymentStrictReceive + contribute_multi_asset
      ↓
  Sign via Freighter → submit → poll
      ↓
  Refresh circle state

Wallet-free onboarding:
  Admin enters phone number
      ↓
  Hash phone number locally (SHA-256)
      ↓
  Register receiver with SDP (src/lib/sdp.ts)
      ↓
  Admin submits add_offchain_member(phone_hash, slot)
      ↓
  SDP sends SMS → member taps link → wallet created → claim_membership()

Fiat on-ramp:
  Member selects anchor (MoneyGram / Cowrie)
      ↓
  SEP-1 discovery → SEP-10 auth → SEP-24 interactive deposit
      ↓
  Member completes payment in anchor's hosted UI
      ↓
  USDC lands in Freighter wallet → member contributes normally
```

---

## Custom Hooks

### `useWallet` (`src/hooks/useWallet.ts`)

```typescript
const { address, connecting, error, connect, disconnect } = useWallet();
```

### `useStellar` (`src/hooks/useStellar.ts`)

```typescript
const {
  loading, error, circleStatus,
  fetchStatus, handleContribute, handleReleasePayout, fetchReputation,
  handleContributeMultiAsset, handleAddOffchainMember, handleConfigureClawback,
} = useStellar();
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```
VITE_CONTRACT_ID=CANM5X47IG3AM5JDG6DVGZ24B3RLBNT5653CXRUEUDWF6JERO4YEX6ZS
VITE_STELLAR_NETWORK=testnet
VITE_RPC_URL=https://soroban-testnet.stellar.org
VITE_REFLECTOR_CONTRACT_ID=
VITE_SIMULATION_ACCOUNT=
VITE_SDP_API_URL=
VITE_SDP_TENANT_ID=
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- [Freighter wallet](https://www.freighter.app/) browser extension installed
- A funded Stellar Testnet account
- A Reflector oracle contract ID for the target network, and an
  SDP instance if you want to test wallet-free onboarding

### Install and run

```bash
git clone https://github.com/Stellar-trust-circles/Stellar-trust-circles-frontend
cd Stellar-trust-circles-frontend
npm install
cp .env.example .env   # fill in all variables, including the new ones
npm run dev
```

Open <http://localhost:5173>

### Available scripts

```bash
npm run dev        # Start dev server at localhost:5173
npm run build      # Type-check then build for production
npm run preview    # Preview the production build locally
npm run lint        # Run ESLint across all .ts and .tsx files
npm run typecheck   # Run tsc --noEmit
```

---

## Wallet Requirements

This app uses the [Freighter](https://www.freighter.app/) browser wallet
exclusively for on-chain actions. Trust Circles never handles private
keys. The SDP flow is the one exception where a *new* member
temporarily has no wallet at all — SDP creates one for them as part of the
claim process, after which they use Freighter like everyone else.

---

## Organisation Repositories

| Repo                                                                                     | Description                                               |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [STC-smart-contracts](https://github.com/Stellar-trust-circles/STC-smart-contracts)        | Soroban contracts — Rust                                       |
| **frontend** (this repo)                                                                    | React + TypeScript web interface                                |
| [documents](https://github.com/Stellar-trust-circles/Stellar-trust-circles-documents)      | Docs, JavaScript SDK, Python SDK, CLI tool, code examples       |

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup instructions and how to
pick up an open issue. Each new component currently has a placeholder or
partial implementation noted directly in its file header (e.g.
`requestSep10Token` in `AnchorFunding.tsx`, the ScVal arg encoding in
`multiAsset.ts`) — those make natural
[`good first issue`](https://github.com/Stellar-trust-circles/Stellar-trust-circles-frontend/issues?q=label%3A%22good+first+issue%22)
candidates.

---

## License

MIT — see [LICENSE](./LICENSE)
