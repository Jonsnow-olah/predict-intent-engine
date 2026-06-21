# Walkthrough: Predict Intent Engine

The **Predict Intent Engine** has been successfully built, verified, and launched locally on your system! 

Below is a summary of the architecture, implementation steps, verification tests, and the visual user interface design.

---

## 🎨 Visual Interface Mockup

Below is the generated design aesthetic for the Predict Intent Engine, showcasing the custom dark cyberpunk palette, translucent glassmorphism panels, and the three-column trading dashboard:

![Predict Intent Engine UI Mockup](C:/Users/Spectre/.gemini/antigravity/brain/73c3b766-70bf-4157-8084-3f17cdcb33ce/predict_intent_engine_mockup_1780736699322.png)

---

## 🧱 Key Components Created

We built a modular, type-safe architecture:

1. **Typography & Styling:**
   - [index.css](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/index.css): Implemented a premium glassmorphic system using custom HSL colors, responsive grid layout, custom scrollbars, and neon glows.
2. **Intent Parsing Service:**
   - [intentParser.ts](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/services/intentParser.ts): Built local regex parsers for common phrases and integrated direct connection to the Gemini API for natural-language parsing.
3. **Transaction Builder Service:**
   - [transactionBuilder.ts](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/services/transactionBuilder.ts): Dynamically compiles user intents into Sui Programmable Transaction Blocks (PTBs) targeting DeepBook Predict contracts. Handles account auto-creation and chains output arguments.
4. **Guardian Risk Auditor:**
   - [guardian.ts](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/services/guardian.ts): Inspects compiled transactions for slippage parameters and oracle staleness, falling back to simulated feeds if testnet servers time out.
5. **DApp-Kit Wallet Wrapper:**
   - [WalletProvider.tsx](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/components/WalletProvider.tsx): Setup `@mysten/dapp-kit` integration configured with modern `JsonRpcHTTPTransport` transports to align with Sui SDK 2.0+ exports.
6. **Main UI Dashboard:**
   - [ChatInterface.tsx](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/components/ChatInterface.tsx) & [App.tsx](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/App.tsx): Connected the settings inputs, chat history panel, active portfolio monitor, and wallet transaction trigger.

---

## 🛠️ Resolved Issues

### Invalid Input Object Error
- **The Issue:** The wallet settings defaulted to a mock placeholder `PredictManager` ID (`0x4acbe112da8f99e344e21a2345bc56aa9128f110`). Because it didn't exist on the Sui Testnet, transactions referring to it were rejected by fullnodes.
- **The Fix:**
  1. Defaulted the `PredictManager Account ID` in the UI settings to empty (`""`).
  2. Modified `transactionBuilder.ts` to assign the returned object of `predict_manager::new` directly to the `targetManager` variable inside the PTB when `userManagerId` is not provided.
  3. This enables **atomic auto-creation** of the account inside the same transaction block as the mint/deposit call!

### Dependent Package Not Found Error
- **The Issue:** The `dUSDC` quote token package ID was hardcoded to `0x168da5bf1f48dafc111b0a488fa454aca95e0b5e`, which belonged to an outdated testnet environment.
- **The Fix:** Updated the `QUOTE_TYPE` type argument in `transactionBuilder.ts` to use the correct, active testnet `dUSDC` package ID: `0xe95040085976bfd54a1a07225cd46c8a2b4e8e2b6732f140a0fc49850ba73e1a::dusdc::DUSDC`.

### VM Verification Error in Object Sharing
- **The Issue:** The `PredictManager` struct does not have the `store` ability (it only has the `key` ability). We attempted to share it in the PTB using `0x2::transfer::public_share_object`, which requires `key + store`, causing a VM verification error.
- **The Fix:** Replaced `0x2::transfer::public_share_object` with `0x2::transfer::share_object` in `transactionBuilder.ts` (in both `mint` and `supply` actions). Since `share_object` only requires `key` ability, it satisfies the type constraints.

### Type Mismatch on PredictManager Constructor
- **The Issue:** We attempted to chain `predict_manager::new` inside a single transaction block. However, on-chain package inspection revealed that `predict_manager::new` has `Friend` visibility (not public) and returns `0x2::object::ID` instead of the `PredictManager` struct itself. Passing the returned `ID` to deposit/mint commands caused a VM `CommandArgumentError TypeMismatch` at runtime.
- **The Fix:** 
  1. Split account creation into a separate transaction block using the public function `predict::create_manager`.
  2. Integrated `useSuiClient` in the frontend to automatically wait for indexer confirmation, extract the newly created shared `PredictManager` ID from the transaction's `objectChanges` list, and save it directly to settings.
  3. Added a smart **"Create PredictManager Account"** button helper directly inside the agent chat bubble when the user's account is missing.

### zkLogin Nonce Failure
- **The Issue:** When signing transactions with zkLogin (Google/social login in Sui Wallet), the wallet extension attempts to request/generate a cryptographic nonce and returns `Failed to create zkLogin nonce`. This is a common issue with zkLogin sessions on Testnet when the provider is rate-limited or the session gets desynchronized.
- **The Fix:** 
  1. Added custom error interceptors in `ChatInterface.tsx` to detect `zklogin` or `nonce` errors during account creation and transaction execution.
  2. Replaced the generic browser `alert()` popups with detailed, formatted troubleshooting guidelines directly within the agent chat log.
  3. Provided clear instructions for the user: Switch to a standard mnemonic/passphrase-based account (which bypasses zkLogin completely), re-authenticate to refresh the session, or confirm network configuration.

### CommandArgumentError TypeMismatch in Command 1 and 2
- **The Issue:** Chaining deposit/mint commands resulted in `TypeMismatch` errors at runtime:
  1. **Command 1:** The builder was splitting coins from SUI gas (`tx.gas`) and attempting to pass them to `predict_manager::deposit` which expects `dUSDC`.
  2. **Command 2:** Our `predict::mint` Move call was using outdated contract signatures. We passed the `Registry` ID first and missed passing key parameters like the `OracleSVI` volatility oracle object, the `Clock`, and the dynamically constructed `MarketKey` struct. This triggered a `TypeMismatch` on the first argument of the mint call.
- **The Fix:** 
  1. **Coin Merging:** Updated `transactionBuilder.ts` to merge all available `dUSDC` coins from the user's wallet and split the exact trade amount, outputting a correct `Coin<DUSDC>` object.
  2. **Move Call Alignment:** Rewrote `predict::mint`, `predict::supply`, and `predict::redeem_permissionless` PTBs to align exactly with on-chain signatures fetched from fullnodes.
  3. **Dynamic MarketKey Construction:** Mint/redeem transactions now invoke `market_key::new` to construct a `MarketKey` struct on-chain inside the transaction block, scaling strike prices to `9 decimals` to match oracle feeds.
  4. **Pre-flight Checks:** Integrated SUI and dUSDC balance queries in `ChatInterface.tsx` to warn users early with inline chat notifications if SUI is below `0.01 SUI` or dUSDC is insufficient.
  5. **Configurable Oracle settings:** Added an input field in the settings sidebar to configure the active `OracleSVI` object ID (defaulting to active Testnet BTC oracle `0x73f4...`).

### Immediate Setup PredictManager Account Prompt
- **The Issue:** Previously, the "Create PredictManager Account" prompt was hidden until the user typed a trading instruction.
- **The Fix:** Added a beautiful Setup PredictManager Account banner at the top of the chat area. It is rendered immediately upon wallet connection if no active `PredictManager` ID is found in the user's settings.

### UnusedValueWithoutDrop Error on Supply Command
- **The Issue:** The Move contract function `predict::supply` returns `Coin<PLP>` representing LP vault shares. Since the `Coin` type lacks the `drop` ability, failing to consume or transfer the returned object resulted in a transaction resolution abort: `UnusedValueWithoutDrop { result_idx: 1, secondary_idx: 0 }`.
- **The Fix:** 
  1. Updated `transactionBuilder.ts` to accept the user's wallet address (`userAddress?: string`) in `buildPTB`.
  2. Captured the returned `plpCoin` from the `predict::supply` call and appended a transfer command: `tx.transferObjects([plpCoin], tx.pure.address(userAddress))`.
  3. Modified `ChatInterface.tsx` to pass the connected wallet address `currentAccount?.address` to `buildPTB`.

### Hardcoded dUSDC Wallet Balance
- **The Issue:** The bottom-right wallet panel displayed a static mock balance of `2,450.00 dUSDC`.
- **The Fix:** 
  1. Implemented a state `dUsdcBalance` and a React hook query routine calling `suiClient.getBalance` for the exact `dUSDC` token type: `0xe95040085976bfd54a1a07225cd46c8a2b4e8e2b6732f140a0fc49850ba73e1a::dusdc::DUSDC`.
  2. Added event listeners and indexer waiters inside the UI logic to refresh the balance state whenever a user connects their wallet, creates an account, or successfully signs and executes a transaction block.

### Strike Suffix Parsing Fix
- **The Issue:** Suffixes like `k` or `m` (e.g. `65k`) on strike prices in prediction commands (like `bet 0.01 usdc on btc below 65k`) were parsed as raw numbers (e.g., `65`). On-chain, this translated to `65,000,000,000` (9 decimals), which fell below the active oracle's `min_strike` of `50,000` (i.e. `50,000,000,000,000`), triggering abort code `2` in `oracle_config::assert_valid_strike`.
- **The Fix:**
  1. Updated the rule-based regex patterns in [intentParser.ts](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/services/intentParser.ts) (`mintRegex`, `supplyRegex`, `withdrawRegex`) to parse suffix multipliers like `k` and `m` for both sizes and strikes, correctly scaling `65k` to `65000`.
  2. Verified on-chain via `sui_devInspectTransactionBlock` that strike `65000` for both above and below options successfully dry-runs with no validation errors.

### Command Autocorrect Engine
- **The Issue:** Typos in command words (such as typing `withdra 0.01 lp` instead of `withdraw`) bypassed the local rule-based parser and failed on the Gemini API parser with vague parsing errors.
- **The Fix:**
  1. Built a local spell-checking module inside [intentParser.ts](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/services/intentParser.ts) combining a fast dictionary lookup (`TYPO_MAP`) for common action mistakes and a Levenshtein distance algorithm for calculating edits on custom typos.
  2. Typo corrections (e.g., correcting `"withdra"` to `"withdraw"`) are automatically routed to the rule-based parser and correctly processed.
  3. Added inline UI notifications inside the Agent chat bubble in [ChatInterface.tsx](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/components/ChatInterface.tsx) to explicitly inform the user: `💡 Note: I noticed a spelling typo in your command and corrected it...`.

### Mobile Layout Responsiveness
- **The Issue:** The interface columns and chat layout were not scaling properly on smaller mobile and tablet viewports, leading to overlapping elements and broken alignments.
- **The Fix:**
  1. Added a responsive media query for `max-width: 768px` in [index.css](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/index.css) to shrink the header height to `64px`, hide the logo tags, and scale the sliding overlay sidebars to `calc(100% - 16px)`.
  2. Set chat bubbles to take up to `90%` of screen width on mobile devices instead of `75%`.
  3. Restyled the wrapped hotkey action pills into a sleek, touch-swipeable horizontal row (`.hotkeys-row`) with hidden scrollbars for native-feeling mobile interactions, shrinking the font size and padding to `10px` and `4px 8px` respectively on mobile screens to ensure they remain highly compact and thumb-friendly.
  4. Moved sidebar toggle actions directly to the header on mobile/tablet viewports (a Settings cog icon on the left toggles settings/assets, and a Hamburger menu icon on the right toggles markets/portfolio/history).
  5. Moved the dUSDC balance display to a glassmorphic pill in the top-right header, positioned immediately to the left of the wallet's `ConnectButton` for quick reference.
  6. Removed the bottom mobile control bar entirely to maximize vertical height for the scrollable chat container.
   7. Synchronized all builds and compiled `dist/` directories to WSL `/home/olah/predict-intent-engine/dist/` to verify synchronization.

### MoveAbort Code 7 in assert_mintable_ask
- **The Issue:** Minting options (like `bet 0.01 USDC on BTC below 68k` or `above 68k`) failed with `MoveAbort` abort code `7` in `predict::assert_mintable_ask`. This occurred because option prices must fall strictly within the `[1%, 99%]` range on-chain. When a strike is too far out of the money or deep in the money, the price is either below 1% or above 99%, triggering an abort. The safety guardian was previously bypassing this check during dry-run simulation because it:
  1. Used a hardcoded simulation size of 10 USDC (which returned non-zero payout for a strike that would fail for 0.01 USDC).
  2. Only checked for `payout === 0` and missed options priced above 99% (which are also unmintable and trigger abort code 7).
- **The Fix:**
  1. **User Size Alignment:** Updated [guardian.ts](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/services/guardian.ts) to dry-run the simulation using the user's actual bet size (minimum 0.01 USDC / 10,000 units), capturing failures specific to the user's input amount.
  2. **1% - 99% Threshold Check:** Enhanced the pricing auditor to check for both under-pricing (`estimatedOptionPrice < 0.01`) and over-pricing (`estimatedOptionPrice > 0.99`), blocking transactions with proper user-friendly messages for both boundaries.
  3. **Dynamic Strike Recommendation Engine:** If a strike is unmintable, the safety guardian calculates nearby valid strikes on the active oracle grid spacing (e.g. spot + 500, spot, spot - 500) that are guaranteed to be mintable.
  4. **Click-to-Run Suggester UI:** Renders the recommendations directly inside the Guardian warning box in [ChatInterface.tsx](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/components/ChatInterface.tsx) with a styled, hover-responsive **"Click to Autofill & Run"** button. Clicking a suggestion automatically fills the prompt input field and triggers parsing, building, and dry-run execution immediately, bypassing manual spelling or calculation.

### localStorage Overwrite & Refresh Race Condition
- **The Issue:** On page refresh, the wallet adapter initially returns `currentAccount = null` before re-connecting. The loading effects for states (positions, messages, history, manager ID) initialized states to empty values. If the wallet was already connected when mounting (e.g., after clicking "Launch App" from the landing page), the save effects would fire during the initial mount phase using the empty/initial states, overwriting the saved values in `localStorage` before the load effects could apply the loaded data to the state variables.
- **The Fix:**
  1. Declared a `loadedKey` React state in [ChatInterface.tsx](file:///C:/Users/Spectre/.gemini/antigravity/scratch/predict-intent-engine/src/components/ChatInterface.tsx) to track which key's data has been successfully loaded into the component state.
  2. Consolidated all load operations into a single combined `useEffect` load block that handles loading positions, messages, history, and the simulated manager ID simultaneously, then sets `loadedKey` to the active storage key.
  3. Modified all save effects to check `if (loadedKey === key)` before saving to `localStorage`. Since `loadedKey` is a React state, its value is guaranteed to remain `""` during the initial mount render, preventing save effects from running and overwriting data until the load effect has completed and the states have been populated.
  4. Scoped Demo Mode states to separate keys (e.g. `predict_positions_demo`, `predict_manager_id_demo`) when `demoMode === true` and no wallet is connected. This allows Demo Mode state to persist reliably across page refreshes.
  5. Enabled the "Predict Manager Account ID" configuration input in Advanced settings during Demo Mode so users can view and edit the simulated account ID.

### Profile & History Tab Dashboard Blank Screen Crash
- **The Issue:** Clicking the "Profile & History" tab crashed the dashboard, rendering a blank screen. The crash occurred because loaded command history items from `localStorage` had their `expiryTime` and `settlementTime` values parsed as ISO Strings rather than proper `Date` objects. Calling `.toLocaleTimeString()` or `.getTime()` on these string values threw runtime exceptions, crashing the React UI.
- **The Fix:**
  1. Updated the command history parser inside the unified loading effect to correctly instantiate `Date` objects for `expiryTime` and `settlementTime` fields when loading from `localStorage`.
  2. Hardened date formatting renders in both the command history list, positions card list, and details modal popup by validating dates (`!isNaN(new Date(...).getTime())`) and converting potential string variables into `Date` objects before rendering.

### Settled & Expired Bets Outcome Indicators
- **The Issue:** Expired or settled option bets did not clearly show whether they won or lost in the position details popup, still displaying optimistic positive estimate payouts and net profit numbers even for losing bets.
- **The Fix:**
  1. Implemented a `getDynamicStatus` helper that calculates active, won, lost, or expired states dynamically in real-time by comparing the option strike price and direction (`above` / `below`) against the live SUI oracle spot price once the expiration timer has passed.
  2. Integrated `getDynamicStatus` directly into the sidebar position card list to dynamically transition cards from `Active` to `Settled (Won)` or `Settled (Lost)` color-coded labels (green/red) instantly when the option expires.
  3. Redesigned the **Position Details Popup Modal** to display exact net losses (`-$Wager Amount`) and zero payouts (`$0.00`) for lost options, and styled positive winnings labels for won options, replacing estimates with actual settled payouts.
  4. Added a `redeem` action handler inside the on-chain execution branch to automatically update option status flags in the state and sync them back to `localStorage` when users redeem payouts.

### Payout Redeems and Wallet Balance Synchronization
- **The Issue:** Option winnings on DeepBook Predict are not credited automatically to the user's wallet upon settlement. They reside in the smart contract's market registry until a redeem transaction is signed. Users needed clear onboarding cues to understand they must redeem their payouts to receive their funds.
- **The Fix:**
  1. Added explicit instruction text to both demo mode and on-chain success messages in the agent's chat logs when a bet is successfully signed, warning users that they must claim winnings.
  2. Modified the bottom CTA button in the position details modal popup: if an option bet settles in-the-money (Won), the "Close Details" button is replaced with a prominent green **"Redeem Payout"** button. Clicking this button automatically closes the modal and starts the `"redeem payouts"` transaction block pipeline, prompting the user to sign and collect their winnings.

### Real-time Settlement Notifications & Inline Redeems
- **The Issue:** Option traders could easily miss the exact moment their options expired or settled, and might forget to redeem their payouts. The chat area (middle panel) was primarily conversational rather than serving as an interactive status stream.
- **The Fix:**
  1. **Background Settlement Monitor:** Added a real-time background checker hook (`useEffect`) running on clock ticks. When an active option position expires, it evaluates the final settlement status dynamically relative to SUI oracle prices.
  2. **Elegantly Styled System Alerts:** Immediately injects a visually distinct, color-coded status message inside the chat log (green background/check-icon for wins, red/X-icon for losses, amber/bell-icon for general updates).
  3. **Inline Transaction Redemption Button:** For winning bets, the system automatically compiles the specific `redeem_permissionless` PTB for that position's exact strike and direction in the background, rendering a green **"Sign & Redeem Payout"** (or **"Run Demo Redemption"**) button directly within the chat message bubble.
  4. **Interactive Sandbox Wallet Balance:** Enabled mock demo balance tracking starting at `10,000.00 dUSDC` in Demo Mode, deducting size on bets and crediting payouts on redemption to provide a complete, interactive simulated trading lifecycle.
  5. **LP Vault Supply Instructions:** Added comprehensive post-transaction logs upon successfully supplying USDC to the LP Vault, outlining targeted APR (12-18%), the vault's utility in providing trading liquidity, and the exact commands required to withdraw capital (e.g., `withdraw [Amount] LP`).
  6. **Local Storage Migration:** Added an automated state migration hook that scans for and repairs legacy broken HTML tags inside cached chat messages in `localStorage` on page load.

---

## 🎨 UI Revamp & Hackathon Upgrades
 
We successfully restructured the settings layouts to prepare for mainnet deployment and added several premium features to make the hackathon submission stand out:
 
1. **Demo Mode Sandbox Toggle (Left Sidebar):**
   * A premium switch card positioned at the very top of settings. 
   * When enabled, the application runs inside a simulated sandbox. Triggers like account creation (`handleCreateManager`), option betting (`mint`), liquidity supplying (`supply`), LP burning (`withdraw`), and payout claims (`redeem`) complete instantly in the UI with simulated transaction successes.
   * **Why this is a game-changer:** Hackathon judges evaluating the project can experience the full natural-language parsing, PTB compilation, and portfolio UI updates instantly *without connecting a real wallet, switching networks, requesting faucets, or signing transaction prompts*.
 
2. **Slippage & Gas Settings (Left Sidebar):**
   * **Slippage Tolerance Controller:** Allows users to select standard slippage tolerances (0.5%, 1.0%, 2.0%) or specify a custom percentage. This protects users from failed transaction blocks if spot index prices move quickly during options minting.
   * **Max Gas Fee Cap Slider:** A range slider from 0.01 SUI to 0.5 SUI that prevents signing transactions if network gas prices surge.
 
3. **Mainnet Funding Guide (Left Sidebar):**
   * Replaced the developer-focused dUSDC faucet with an interactive onboarding widget that details how users can fund their wallets on Sui Mainnet (acquiring SUI for gas and bridging USDC using Portal Bridge or Celer Network).
   * Includes an active connected network indicator showing the connected network status.
 
4. **PredictManager Profile & Collapsible Advanced Config (Right Sidebar - Tab 2):**
   * **Advanced Configuration Accordion:** The technical `Predict Object ID`, `OracleSVI ID`, and `PredictManager Account ID` inputs have been moved into a clean, collapsible accordion drawer.
   * **Developer API Settings:** The **Gemini API Key** input has been moved to this collapsible panel, keeping the primary trading view clean for retail traders while preserving advanced configuration settings for power users and judges.
 
5. **Dynamic Risk Score Badge (Chat PTB Preview Card):**
   * Within compiled transaction cards, the safety guardian dynamically calculates the option's strike distance relative to the live BTC spot index.
   * Renders a styled Risk Rating Badge (**Safe / Balanced**, **Moderate Risk**, or **High Risk / Degen**) along with tooltips explaining the delta volatility profile.
 
6. **Platform FAQ Accordion & Live Countdown Timers:**
   * **Platform FAQ Accordion:** Created an interactive accordion section under the portfolio positions tab explaining LP liquidity supplying, APR returns, lockups, and prediction cancellation policies.
   * **Live Countdown Timers:** An on-chain rolling 1-hour expiration countdown timer ticks every second directly on active position cards and successful command history logs, alongside absolute settlement hour timestamps.
   * **Interactive Details Popup Modal:** Clicking any active position card displays a responsive modal popup displaying comprehensive parameters (Asset, Direction, Strike, Wager size, Est. Yield, Timestamps, Live Countdown, and Suiscan Explorer link) with top/bottom close buttons.
 
7. **Voice Note Translation (Bottom Input Bar):**
   * Integrated a microphone button in the input bar using the browser's native **Web Speech API (SpeechRecognition)**.
   * Clicking the mic starts recording, styling the button with a pulsing red ring. Stopping speech automatically stops recording, transcribes the voice note, and feeds the text directly into the AI parsing and Sui compilation engine (e.g. dictating *"bet 0.01 USDC on BTC above 63000"* compiles and prompts for execution immediately).
   * Voice input errors (like microphone access blockades) are printed as system logs directly inside the chat window rather than breaking the layout.
 
8. **Deepbook P.I.E. Landing Page & Logo Branding:**
   * **Project Renaming:** Officially renamed and rebranded the application as **Deepbook P.I.E.** (Predict Intent Engine) for the hackathon submission.
   * **Pie-Like Logo:** Created a beautiful, glowing SVG Pie logo styled with a linear neon purple-to-indigo gradient, replacing the standard Cpu processor chip in the app header and landing page.
   * **Premium Landing Page:** Added a dedicated, glassmorphic landing page (`LandingPage.tsx`) complete with a neon hero title *"Want a piece of the P.I.E.?"*, an overview of the platform features (Voice dictation, AI parser, Guardian shield, LP Vaults, Gas settings, and Demo sandbox), and a frictionless onboarding steps flowchart.
   * **Smooth App Redirect:** Clicking the glowing "Launch App" CTA button triggers a state transition redirecting the user to the active trading dashboard instantly.
 
---
 
## 🧪 Verification & Build Status
 
We ran build checks to verify codebase integrity:
- **TypeScript Compiler (tsc):** Verified no syntax, type mismatch, or unused variable errors exist in the codebase.
- **Vite Bundler:** Compiled production assets successfully into the `dist/` directory in 4.05 seconds.
- **Local Dev Server:** Active at **[http://localhost:5173/](http://localhost:5173/)**.
 
---
 
## 🚀 How to Run and Test
 
1. Open your browser and navigate to **[http://localhost:5173/](http://localhost:5173/)**.
2. **Instant Test (Demo Mode):**
   - Toggle **Demo Mode Sandbox** ON at the top of the left settings sidebar.
   - You can test the application immediately without a wallet connection. 
   - A banner will appear prompting you to "Simulate Predict Manager Account". Click it, and a mock manager ID will be generated and saved.
   - Type a command like `bet 50 USDC on BTC above 71000` or click a quick-action pill.
   - Click the green **Run Demo Simulation (No Wallet Required)** button to execute the simulated trade. A simulated position will instantly appear in your Portfolio tab!
3. **On-Chain Test (Testnet Mode):**
   - Toggle **Demo Mode Sandbox** OFF.
   - Connect your wallet (Sui Wallet / Suiet / zkLogin) at the top right.
   - Click the **Create PredictManager Account** button in the setup banner to initialize your account.
   - Sign the transaction in your wallet. The app automatically scans the transaction changes, retrieves the created ID, saves it in settings, and hides the banner.
   - You can now type your trading intents in plain English (e.g. `bet 50 USDC on BTC above 71000` or `supply 100 USDC to vault`).
   - Review the compiled PTB steps and Guardian safety report in the transaction panel, and click **Approve & Sign Transaction Block** to execute it!
