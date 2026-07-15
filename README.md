cat > /mnt/user-data/outputs/frontend-README.md << 'ENDOFFILE'
<div align="center">

# Trust Circles — Frontend

**React + TypeScript web interface for the Stellar Trust Circles platform**

*A mobile-first UI for decentralized rotating savings groups on Stellar*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built on Stellar](https://img.shields.io/badge/Built%20on-Stellar-7C3AED)](https://stellar.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-18.3-61DAFB)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.3-646CFF)](https://vite.dev)

</div>

---

## What this is

The Trust Circles frontend is a browser-based application that lets users create and participate in decentralized rotating savings groups. It connects to the Trust Circle Soroban smart contract deployed on Stellar via the Freighter wallet browser extension — no private keys are ever handled by the app.

The interface is designed for users with no prior blockchain experience. Every interaction is expressed in plain language: no raw addresses shown unnecessarily, no crypto jargon, no unexplained technical states.

---

## Tech Stack

| Tool | Version | Purpose |
|------|---------|---------|
| React | 18.3 | UI framework |
| TypeScript | 5.4 | Type safety across all contract interactions |
| Vite | 5.3 | Dev server and production bundler |
| Tailwind CSS | 3.4 | Utility-first styling |
| Stellar JS SDK | 12.0 | Contract invocation, transaction building, Soroban RPC |
| Freighter API | 2.0 | Browser wallet connection and transaction signing |
| React Router DOM | 6.23 | Client-side navigation |
| ESLint + TypeScript ESLint | 9.x / 8.x | Code linting |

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
│   │   ├── CallToAction.tsx       # CTA section on landing page
│   │   ├── CirclesView.tsx        # My Circles dashboard — list of user's circles
│   │   ├── ContentSections.tsx    # How it works / feature explanation sections
│   │   ├── CreateCircle.tsx       # Create circle form (modal + standalone)
│   │   ├── Footer.tsx             # Site footer
│   │   ├── HeroSection.tsx        # Landing page hero
│   │   ├── HomeDashboard.tsx      # Dashboard for connected wallet
│   │   ├── HomePage.tsx           # Landing page for unauthenticated visitors
│   │   ├── MobileNavbar.tsx       # Bottom navigation bar for mobile
│   │   ├── Navbar.tsx             # Top navigation bar
│   │   ├── ProfileView.tsx        # Reputation score and circle history
│   │   └── WalletView.tsx         # Wallet connection and address details
│   ├── hooks/
│   │   ├── useStellar.ts          # Contract state and action hooks
│   │   └── useWallet.ts           # Freighter wallet connection hook
│   ├── lib/
│   │   ├── stellar.ts             # All Soroban RPC and contract calls
│   │   └── types.ts               # TypeScript types mirroring Soroban structs
│   ├── App.tsx                    # Root component — routing and view state
│   ├── index.css                  # Tailwind base + custom CSS variables
│   ├── main.tsx                   # React entry point
│   └── vite-env.d.ts              # Vite env variable type declarations
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js             # Custom design tokens (purple, teal, lilac palette)
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## Pages and Views

The app uses a single-page architecture with view state managed in `App.tsx` and URL synced via `window.history.pushState`.

| View | Route | Component | Description |
|------|-------|-----------|-------------|
| Landing | `/` | `HomePage` | Shown to unauthenticated visitors — explains Trust Circles, prompts wallet connect |
| Dashboard | `/` (connected) | `HomeDashboard` | Main hub after wallet connection — shows the user's active circles |
| My Circles | `/circles` | `CirclesView` | Full list of circles the connected wallet belongs to |
| Create Circle | `/create` | `CreateCircle` | Form to create a new savings circle |
| Wallet | `/wallet` | `WalletView` | Connected wallet address, network info, disconnect |
| Profile | `/profile` | `ProfileView` | On-chain reputation score, tier, and contribution history |

### Navigation

- **Desktop:** Top navbar (`Navbar.tsx`) with links to all views and the connected wallet address
- **Mobile:** Bottom navigation bar (`MobileNavbar.tsx`) with icon-based navigation

---

## Design System

The UI uses a custom Tailwind token set defined in `tailwind.config.js`, based on:

**Colors:**
- **Purple** (`primary`, `#5335A1` / `#6B4FBB`) — primary actions, navigation, branding
- **Teal / Green** (`secondary-container`, `#A0F3D4`) — success states, contributions confirmed
- **Lilac** (`surface-container-low`, `#F8F1FF`) — background surfaces
- **Amber / Tertiary** — warnings and alerts only

**Typography:**
- Body and UI: system sans-serif stack via Tailwind defaults
- Wallet addresses and contract IDs: `font-mono`

**Layout tokens:**
- `max-w-container-max` — maximum content width
- `px-margin-mobile` / `px-gutter` — responsive horizontal padding
- `rounded-xl`, `p-lg`, `gap-md` — spacing and shape system

---

## Type System

`src/lib/types.ts` mirrors every Soroban contract struct so TypeScript catches mismatches between the frontend and the on-chain contract at compile time.

```typescript
// Circle state returned by get_circle
interface CircleStatus {
  name: string;
  admin: string;
  isActive: boolean;
  currentCycle: number;
  payoutIndex: number;
  cycleDeadline: string;     // ISO 8601 timestamp
  contributionUsdc: number;  // human-readable (e.g. 10.00)
  members: string[];
}

// Governance proposal types mirroring the Rust enum
type ProposalType =
  | { tag: "ChangeAmount"; value: bigint }
  | { tag: "ChangeCycleLength"; value: bigint }
  | { tag: "AddMember"; value: string }
  | { tag: "RemoveMember"; value: string };

// Reputation tier derived from score
type ReputationTier = "New member" | "Building trust" | "Trusted";
// 0–49 → New member | 50–99 → Building trust | 100+ → Trusted
```

---

## Contract Integration

All contract interactions are centralized in `src/lib/stellar.ts`. Functions are split into two categories:

### Write functions (require Freighter signing)

These build a Soroban transaction, simulate it to get the resource footprint, prompt Freighter to sign, submit to the network, and poll for confirmation.

| Function | Contract call | Description |
|----------|--------------|-------------|
| `createCircle(params, publicKey)` | `create_circle` | Creates a new circle from the form inputs |
| `contribute(publicKey)` | `contribute` | Submits the member's contribution for the current cycle |
| `releasePayout(publicKey)` | `release_payout` | Releases the pot to the next recipient |
| `restartCircle(publicKey)` | `restart_circle` | Restarts a completed circle |
| `vouch(voucher, newcomer)` | `vouch` | Records an on-chain vouch for a newcomer |
| `vote(voter, proposalId, voteYes)` | `vote` | Casts a vote on a governance proposal |
| `executeProposal(caller, proposalId)` | `execute_proposal` | Applies a passed proposal |

### Read functions (free — Soroban simulation only)

These simulate a transaction against the RPC without signing or submitting — no fees charged.

| Function | Contract call | Description |
|----------|--------------|-------------|
| `getCircleStatus()` | `get_circle` | Reads and formats the current circle state |
| `getReputation(address)` | `get_reputation` | Returns a member's reputation score |
| `hasContributed(address, cycle)` | `has_contributed` | Checks contribution status for a cycle |
| `getVouches(address)` | `get_vouches` | Returns vouch count for an address |
| `getProposal(proposalId)` | `get_proposal` | Returns a proposal's full detail |

### Transaction flow

```
Build transaction
    ↓
Simulate (get resource footprint + fee estimate)
    ↓
Assemble transaction with simulation data
    ↓
Sign via Freighter (wallet popup)
    ↓
Submit to Stellar network via Soroban RPC
    ↓
Poll getTransaction() until confirmed
    ↓
Refresh UI state
```

---

## Custom Hooks

### `useWallet` (`src/hooks/useWallet.ts`)
Manages Freighter wallet connection state.

```typescript
const { address, connecting, error, connect, disconnect } = useWallet();
```

| Property | Type | Description |
|----------|------|-------------|
| `address` | `string \| null` | Connected wallet public key |
| `connecting` | `boolean` | True while the Freighter connection is in progress |
| `error` | `string \| null` | Connection error message if Freighter is not installed or rejected |
| `connect()` | `() => Promise<void>` | Initiates wallet connection |
| `disconnect()` | `() => void` | Clears wallet state |

### `useStellar` (`src/hooks/useStellar.ts`)
Wraps contract calls with loading and error state.

```typescript
const {
  loading, error, circleStatus,
  fetchStatus, handleContribute, handleReleasePayout, fetchReputation
} = useStellar();
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
VITE_CONTRACT_ID=CANM5X47IG3AM5JDG6DVGZ24B3RLBNT5653CXRUEUDWF6JERO4YEX6ZS
VITE_STELLAR_NETWORK=testnet
VITE_RPC_URL=https://soroban-testnet.stellar.org
```

All three variables are typed in `src/vite-env.d.ts` to prevent runtime surprises.

| Variable | Testnet value | Mainnet value |
|----------|--------------|--------------|
| `VITE_CONTRACT_ID` | See contracts repo README | TBD post-audit |
| `VITE_STELLAR_NETWORK` | `testnet` | `mainnet` |
| `VITE_RPC_URL` | `https://soroban-testnet.stellar.org` | `https://soroban-mainnet.stellar.org` |

---

## Getting Started

### Prerequisites

- Node.js 18+
- [Freighter wallet](https://www.freighter.app/) browser extension installed
- A funded Stellar Testnet account

### Install and run

```bash
git clone https://github.com/Stellar-trust-circles/frontend
cd Stellar-trust-circles-frontend
npm install
cp .env.example .env   # fill in VITE_CONTRACT_ID
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Available scripts

```bash
npm run dev        # Start dev server at localhost:5173
npm run build      # Type-check then build for production
npm run preview    # Preview the production build locally
npm run lint       # Run ESLint across all .ts and .tsx files
npm run typecheck  # Run tsc --noEmit — catch type errors without building
```

---

## Wallet Requirements

This app uses the [Freighter](https://www.freighter.app/) browser wallet exclusively. Freighter is a non-custodial Stellar wallet available as a Chrome and Firefox extension.

- Trust Circles never handles private keys
- All transaction signing happens inside the Freighter extension
- The app connects via `@stellar/freighter-api` v2.0

If Freighter is not installed, the wallet connection flow shows an installation prompt with a direct link to the extension store.

---

## Organisation Repositories

| Repo | Description |
|------|-------------|
| [STC-smart-contracts](https://github.com/Stellar-trust-circles/STC-smart-contracts) | Soroban contracts — Rust |
| **frontend** (this repo) | React + TypeScript web interface |
| [documents](https://github.com/Stellar-trust-circles/documents) | Docs, JavaScript SDK, Python SDK, CLI tool, code examples |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup instructions and how to pick up an open issue.

Issues tagged [`good first issue`](../../issues?q=label%3A%22good+first+issue%22) are a great place to start.

---

## License

MIT — see [LICENSE](LICENSE)
