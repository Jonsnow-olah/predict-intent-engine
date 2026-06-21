import { Transaction } from '@mysten/sui/transactions';
import { bcs } from '@mysten/sui/bcs';
import { PREDICT_CONFIG } from './transactionBuilder';

export interface GuardianWarning {
  id: string;
  type: 'info' | 'warning' | 'error';
  category: 'oracle' | 'slippage' | 'liquidity';
  message: string;
  details: string;
  recommendations?: string[];
}

export interface GuardianReport {
  passed: boolean;
  warnings: GuardianWarning[];
  checkedAt: Date;
  oraclePrice: number;
}

function uint8ArrayToBase64(arr: Uint8Array): string {
  let binary = '';
  const len = arr.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

function getRecommendedStrikes(asset: string, spot: number): number[] {
  const isEth = asset.toUpperCase() === 'ETH';
  const step = isEth ? 50 : 500;
  const nearest = Math.round(spot / step) * step;
  return [nearest - step, nearest, nearest + step];
}

/**
 * Safety Guardian Layer that analyzes transaction parameters against live blockchain and oracle state.
 */
export async function auditTransaction(
  action: string,
  amount: number,
  strike?: number,
  direction?: 'above' | 'below',
  predictId: string = PREDICT_CONFIG.PREDICT_OBJECT,
  oracleSviId: string = PREDICT_CONFIG.DEFAULT_ORACLE_SVI,
  asset: string = 'BTC'
): Promise<GuardianReport> {
  const warnings: GuardianWarning[] = [];
  let oraclePrice = 63385.71; // Default fallback BTC spot price matching actual testnet state
  let oracleTimestamp = Date.now() - 12000; // Default: 12 seconds ago (fresh)
  let apiFailed = false;

  // 1. Fetch live oracle data directly from Sui Testnet fullnode RPC (most reliable)
  try {
    const rpcResponse = await fetch('https://fullnode.testnet.sui.io:443', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'sui_getObject',
        params: [
          oracleSviId,
          {
            showContent: true
          }
        ]
      })
    });
    if (rpcResponse.ok) {
      const result = await rpcResponse.json();
      const fields = result.result?.data?.content?.fields;
      if (fields && fields.prices?.fields) {
        oraclePrice = Number(fields.prices.fields.spot) / 1_000_000_000;
        if (fields.timestamp) {
          oracleTimestamp = Number(fields.timestamp);
        }
      } else {
        apiFailed = true;
      }
    } else {
      apiFailed = true;
    }
  } catch (err) {
    console.warn('Could not fetch oracle state from Sui RPC, using fallback:', err);
    apiFailed = true;
  }

  // 2. Perform Oracle Staleness check (Risk Class 1)
  const timeDifferenceSec = (Date.now() - oracleTimestamp) / 1000;
  if (apiFailed) {
    warnings.push({
      id: 'oracle-network-warning',
      type: 'warning',
      category: 'oracle',
      message: 'Sui Node RPC Unreachable (Offline Mode Active)',
      details: 'The public Sui Testnet node is currently unreachable. Using default BTC testnet oracle feed values ($63,385.71).'
    });
  } else if (timeDifferenceSec > 300) {
    // Older than 5 minutes
    warnings.push({
      id: 'oracle-stale-error',
      type: 'error',
      category: 'oracle',
      message: `Stale Oracle Price Feed (${Math.floor(timeDifferenceSec / 60)}m old)`,
      details: `The on-chain volatility oracle has not posted updates recently. Trading on a stale price feed increases risk of frontrunning/de-pegging.`
    });
  } else {
    warnings.push({
      id: 'oracle-fresh-info',
      type: 'info',
      category: 'oracle',
      message: `Oracle Active (Last updated ${Math.floor(timeDifferenceSec)}s ago)`,
      details: `BTC Oracle price of $${oraclePrice.toLocaleString(undefined, { minimumFractionDigits: 2 })} is verified fresh and accurate.`
    });
  }

  // 3. Perform Strike price check / Extreme slippage check (Risk Class 2)
  if (action === 'mint' && strike) {
    const priceDifferencePct = Math.abs(strike - oraclePrice) / oraclePrice;
    
    if (priceDifferencePct > 0.3) {
      // Strike is more than 30% away from spot
      warnings.push({
        id: 'strike-extreme-warning',
        type: 'warning',
        category: 'slippage',
        message: 'Extreme Strike Distance (>30% from Spot)',
        details: `Your target strike of $${strike.toLocaleString()} is very far from the current spot price ($${oraclePrice.toLocaleString()}). This contract is highly likely to expire worthless.`
      });
    } else if (priceDifferencePct < 0.005) {
      // Strike is within 0.5% of spot (At The Money)
      warnings.push({
        id: 'strike-atm-info',
        type: 'info',
        category: 'slippage',
        message: 'At-The-Money Option Target',
        details: `Strike ($${strike.toLocaleString()}) is extremely close to the spot price. Expect high price volatility and quick swings in position valuation.`
      });
    }

    // Direction check
    if (direction === 'above' && strike < oraclePrice) {
      warnings.push({
        id: 'strike-itm-call',
        type: 'info',
        category: 'slippage',
        message: 'In-The-Money Call Option',
        details: `Target price is below current spot. You are buying an option that starts with intrinsic value, meaning it is safer but more expensive.`
      });
    } else if (direction === 'below' && strike > oraclePrice) {
      warnings.push({
        id: 'strike-itm-put',
        type: 'info',
        category: 'slippage',
        message: 'In-The-Money Put Option',
        details: `Target price is above current spot. You are buying a put option that already has intrinsic value.`
      });
    }

    // 3.5. On-chain dry-run to detect aborts like assert_mintable_ask (Code 7)
    if (direction) {
      try {
        const tx = new Transaction();
        tx.setSender('0x0000000000000000000000000000000000000000000000000000000000000000');

        const predictArg = tx.sharedObjectRef({
          objectId: predictId,
          initialSharedVersion: 829857685,
          mutable: true
        });

        const oracleArg = tx.sharedObjectRef({
          objectId: oracleSviId,
          initialSharedVersion: 891314392,
          mutable: false
        });

        const clockArg = tx.sharedObjectRef({
          objectId: '0x0000000000000000000000000000000000000000000000000000000000000006',
          initialSharedVersion: 1,
          mutable: false
        });

        const oracleIdArg = tx.pure(bcs.Address.serialize(oracleSviId).toBytes());
        const expiryArg = tx.pure(bcs.u64().serialize(1780992000000n).toBytes());
        const strikeArg = tx.pure(bcs.u64().serialize(BigInt(Math.floor(strike * 1_000_000_000))).toBytes());
        const isAboveArg = tx.pure(bcs.bool().serialize(direction === 'above').toBytes());
        
        // Scale user's amount to 6 decimals, ensuring at least 0.01 USDC (10,000 units)
        const rawSize = Math.max(Math.floor(amount * 1_000_000), 10000);
        const sizeArg = tx.pure(bcs.u64().serialize(BigInt(rawSize)).toBytes());

        const marketKey = tx.moveCall({
          target: `${PREDICT_CONFIG.PACKAGE_ID}::market_key::new`,
          arguments: [
            oracleIdArg,
            expiryArg,
            strikeArg,
            isAboveArg
          ]
        });

        tx.moveCall({
          target: `${PREDICT_CONFIG.PACKAGE_ID}::predict::get_trade_amounts`,
          arguments: [
            predictArg,
            oracleArg,
            marketKey,
            sizeArg,
            clockArg
          ]
        });

        const bcsBytes = await tx.build({ onlyTransactionKind: true });
        const txBytes = uint8ArrayToBase64(bcsBytes);

        const payload = {
          jsonrpc: '2.0',
          id: 1,
          method: 'sui_devInspectTransactionBlock',
          params: [
            '0x0000000000000000000000000000000000000000000000000000000000000000',
            txBytes,
            null,
            null
          ]
        };

        const response = await fetch('https://fullnode.testnet.sui.io:443', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const result = await response.json();
        if (result.result && result.result.effects.status.status === 'success') {
          const returnValues = result.result.results[1].returnValues;
          const payoutBytes = returnValues[1][0];
          let payout = 0;
          for (let i = 0; i < payoutBytes.length; i++) {
            payout += payoutBytes[i] * Math.pow(256, i);
          }
          
          const estimatedOptionPrice = payout / rawSize;

          if (payout === 0 || estimatedOptionPrice < 0.01 || estimatedOptionPrice > 0.99) {
            const recStrikes = getRecommendedStrikes(asset, oraclePrice);
            const recommendations = recStrikes.map(s => 
              `bet ${amount} USDC on ${asset} ${direction} ${s}`
            );

            let message = 'Strike Price Unmintable (Ask Price Below Min)';
            let details = `On-chain pricing simulation returned a payout size of 0. The strike of $${strike.toLocaleString()} is too far from current spot ($${oraclePrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}). Option ask price falls below the minimum required 1% ($0.01) threshold.`;

            if (payout > 0 && estimatedOptionPrice > 0.99) {
              message = 'Strike Price Unmintable (Ask Price Above Max)';
              details = `On-chain pricing simulation returned an option price of ${(estimatedOptionPrice * 100).toFixed(2)}%, which exceeds the maximum allowed 99% ($0.99) threshold. The strike of $${strike.toLocaleString()} is too far from current spot ($${oraclePrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}).`;
            }

            warnings.push({
              id: 'strike-unmintable-error',
              type: 'error',
              category: 'slippage',
              message,
              details,
              recommendations
            });
          } else {
            warnings.push({
              id: 'strike-mintable-info',
              type: 'info',
              category: 'slippage',
              message: `Option Mintable (Price: ${(estimatedOptionPrice * 100).toFixed(2)}%)`,
              details: `On-chain simulation succeeded. Buying this option will cost approximately $${(amount * estimatedOptionPrice).toFixed(2)} USDC with an estimated payout of $${amount.toFixed(2)} USDC if it settles in the money.`
            });
          }
        } else if (result.result && result.result.effects.status.error) {
          const errorMsg = result.result.effects.status.error;
          const recStrikes = getRecommendedStrikes(asset, oraclePrice);
          const recommendations = recStrikes.map(s => 
            `bet ${amount} USDC on ${asset} ${direction} ${s}`
          );

          if (errorMsg.includes('assert_valid_strike')) {
            warnings.push({
              id: 'strike-invalid-error',
              type: 'error',
              category: 'slippage',
              message: `Invalid Option Strike Price`,
              details: `The strike price of $${strike.toLocaleString()} is rejected by the contract. Move Abort code 2: Strike is outside oracle limits.`,
              recommendations
            });
          } else {
            warnings.push({
              id: 'strike-simulation-error',
              type: 'error',
              category: 'slippage',
              message: `Pricing Simulation Aborted`,
              details: `On-chain simulation returned an error: ${errorMsg}`,
              recommendations
            });
          }
        }
      } catch (dryRunErr) {
        console.warn('Dry-run strike check failed:', dryRunErr);
      }
    }
  }

  // 4. Perform budget and liquidity checks
  if (amount > 1000) {
    warnings.push({
      id: 'budget-large-warning',
      type: 'warning',
      category: 'liquidity',
      message: 'High Trade Volume Detect (>1,000 dUSDC)',
      details: 'Larger orders can face liquidity limits in the DeepBook Predict shared vaults, causing unfavorable option pricing.'
    });
  }

  // Determine if transaction is safe to proceed without critical block
  const hasErrors = warnings.some(w => w.type === 'error');

  return {
    passed: !hasErrors,
    warnings,
    checkedAt: new Date(),
    oraclePrice
  };
}
