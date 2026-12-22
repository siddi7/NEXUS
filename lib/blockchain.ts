// ============================================================
// NEXUS — Blockchain Utilities
// Write decisions to BSC Testnet via ethers.js
// ============================================================

import { ethers } from 'ethers'

// ABI — only the functions we actually call
export const DECISION_LOGGER_ABI = [
  'function logDecision(string asset, string action, uint8 confidence, string reason) returns (uint256)',
  'function getRecentDecisions(uint256 count) view returns (tuple(uint256 id, string asset, string action, uint8 confidence, string reason, uint256 timestamp, address logger)[])',
  'function totalDecisions() view returns (uint256)',
  'event DecisionLogged(uint256 indexed id, string asset, string action, uint8 confidence, string reason, uint256 timestamp)',
]

// BSC Testnet RPC
const BSC_TESTNET_RPC = 'https://data-seed-prebsc-1-s1.binance.org:8545/'

export interface OnChainDecision {
  id:         number
  asset:      string
  action:     string
  confidence: number
  reason:     string
  timestamp:  number
  txHash:     string
}

// SERVER SIDE: Write a decision to the blockchain
// This runs in API routes, never in the browser
export async function writeDecisionToChain(
  asset:      string,
  action:     string,
  confidence: number,
  reason:     string
): Promise<{ txHash: string; decisionId: string } | null> {
  if (process.env.NEXUS_ENABLE_TESTNET_LOGGING !== 'true') return null
  try {
    const privateKey       = process.env.PRIVATE_KEY
    const contractAddress  = process.env.CONTRACT_ADDRESS

    if (!privateKey || !contractAddress) {
      console.warn('NEXUS: Missing PRIVATE_KEY or CONTRACT_ADDRESS — skipping on-chain log')
      return null
    }

    if (contractAddress === '0x0000000000000000000000000000000000000000') {
      console.warn('NEXUS: CONTRACT_ADDRESS not set yet')
      return null
    }

    const provider = new ethers.JsonRpcProvider(BSC_TESTNET_RPC)
    const wallet   = new ethers.Wallet(privateKey, provider)
    const contract = new ethers.Contract(contractAddress, DECISION_LOGGER_ABI, wallet)

    // Truncate reason to 100 chars to avoid gas issues
    const safeReason = reason.substring(0, 100)
    const safeConf   = Math.min(100, Math.max(0, Math.round(confidence)))

    const tx = await contract.logDecision(
      asset.toUpperCase(),
      action.toUpperCase(),
      safeConf,
      safeReason
    )

    const receipt = await tx.wait()

    // Extract decisionId from event logs
    const iface = new ethers.Interface(DECISION_LOGGER_ABI)
    let decisionId = '0'
    for (const log of receipt.logs) {
      try {
        const parsed = iface.parseLog(log)
        if (parsed?.name === 'DecisionLogged') {
          decisionId = parsed.args[0].toString()
          break
        }
      } catch {}
    }

    return { txHash: receipt.hash, decisionId }
  } catch (error) {
    console.error('NEXUS: Chain write error:', error)
    return null
  }
}

// CLIENT SIDE: Read recent decisions (read-only, no private key needed)
export async function getRecentOnChainDecisions(count = 5): Promise<OnChainDecision[]> {
  try {
    const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || 
                            process.env.CONTRACT_ADDRESS

    if (!contractAddress || contractAddress === '0x0000000000000000000000000000000000000000') {
      return getMockChainDecisions()
    }

    const provider = new ethers.JsonRpcProvider(BSC_TESTNET_RPC)
    const contract = new ethers.Contract(contractAddress, DECISION_LOGGER_ABI, provider)

    const decisions = await contract.getRecentDecisions(count)

    return decisions.map((d: { id: bigint; asset: string; action: string; confidence: bigint; reason: string; timestamp: bigint }) => ({
      id:         Number(d.id),
      asset:      d.asset,
      action:     d.action,
      confidence: Number(d.confidence),
      reason:     d.reason,
      timestamp:  Number(d.timestamp) * 1000,
      txHash:     '',
    }))
  } catch (error) {
    console.error('NEXUS: Read chain error:', error)
    return getMockChainDecisions()
  }
}

function getMockChainDecisions(): OnChainDecision[] {
  const actions = ['BUY', 'HOLD', 'SELL', 'BUY', 'WAIT']
  const assets  = ['BNB', 'BTC', 'ETH', 'BNB', 'SOL']
  return actions.map((action, i) => ({
    id:         i,
    asset:      assets[i],
    action,
    confidence: 60 + Math.floor(Math.random() * 30),
    reason:     'AI consensus decision logged on BNB Chain testnet',
    timestamp:  Date.now() - i * 180000,
    txHash:     '0x' + Math.random().toString(16).substring(2, 42).padEnd(40, '0'),
  }))
}

export function formatTxHash(hash: string): string {
  if (!hash || hash.length < 10) return '—'
  return `${hash.substring(0, 6)}...${hash.substring(hash.length - 4)}`
}

export function getTxUrl(hash: string): string {
  return `https://testnet.bscscan.com/tx/${hash}`
}
