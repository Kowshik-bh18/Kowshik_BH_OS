export type ScenarioInput = {
  replicas: number
  demandRps: number
  trafficSkewPercent: number
  networkLatencyMs: number
  nodeFailure: boolean
  agentToolFailure: boolean
}

export type ScenarioOutcome =
  | 'healthy'
  | 'outage'
  | 'overloaded'
  | 'agent_degraded'
  | 'latency_degraded'

export type ScenarioResult = {
  replicas: number
  failedReplicas: number
  survivingReplicas: number
  estimatedCapacityRps: number
  capacityMarginRps: number
  estimatedP95Ms: number
  outcome: ScenarioOutcome
}

function clampInteger(value: number, minimum: number, maximum: number, fallback: number) {
  if (!Number.isFinite(value)) return fallback
  return Math.min(maximum, Math.max(minimum, Math.round(value)))
}

export function simulateScenario(input: ScenarioInput): ScenarioResult {
  const replicas = clampInteger(input.replicas, 1, 12, 3)
  const demandRps = clampInteger(input.demandRps, 50, 1000, 180)
  const trafficSkewPercent = clampInteger(input.trafficSkewPercent, 0, 80, 0)
  const networkLatencyMs = clampInteger(input.networkLatencyMs, 0, 400, 20)
  const failedReplicas = input.nodeFailure ? Math.ceil(replicas / 3) : 0
  const survivingReplicas = Math.max(0, replicas - failedReplicas)
  const estimatedCapacityRps = Math.floor(
    (survivingReplicas * 100) / (1 + trafficSkewPercent / 100),
  )
  const overloaded = estimatedCapacityRps < demandRps
  const estimatedP95Ms =
    80 +
    networkLatencyMs +
    Math.round(trafficSkewPercent * 0.4) +
    (input.agentToolFailure ? 120 : 0) +
    (overloaded ? 100 : 0)

  let outcome: ScenarioOutcome = 'healthy'
  if (survivingReplicas === 0) outcome = 'outage'
  else if (overloaded) outcome = 'overloaded'
  else if (input.agentToolFailure) outcome = 'agent_degraded'
  else if (estimatedP95Ms > 250) outcome = 'latency_degraded'

  return {
    replicas,
    failedReplicas,
    survivingReplicas,
    estimatedCapacityRps,
    capacityMarginRps: estimatedCapacityRps - demandRps,
    estimatedP95Ms,
    outcome,
  }
}
