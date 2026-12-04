export type AutonomyMode = 'human_approval_required' | 'human_review_on_exception'
export type ReviewStatus = 'queued' | 'running' | 'awaiting_human_approval' | 'awaiting_manual_review' | 'completed' | 'failed'
export type Outcome = 'approve' | 'reject' | 'refer_for_manual_review'
export type AgentKey = 'document_completeness' | 'identity_consistency' | 'risk_indicator' | 'recommendation'
export type FindingSeverity = 'info' | 'warning' | 'critical'

export interface OnboardingCase {
  id: string
  createdAt: string
  customerProfile: { customerType: 'individual' | 'company'; displayName: string; dateOfBirth?: string }
  identityDetails: { documentType: string; documentReference: string; issuingCountry: string; expiresOn?: string }
  addressDetails: { line1: string; city: string; region?: string; postalCode: string; country: string }
  employmentOrCompany: { relationshipType: 'employment' | 'company'; organizationName: string; roleOrBusinessPurpose: string }
  supportingDocuments: Array<{ id: string; documentType: string; fileName: string; provided: boolean; notes?: string }>
  riskIndicators: Array<{ id: string; category: string; level: 'low' | 'medium' | 'high'; description: string }>
}

export interface AgentFinding {
  code: string
  severity: FindingSeverity
  message: string
  evidence: string[]
}

export interface AgentOutput {
  agent: AgentKey
  summary: string
  completion: 'complete' | 'incomplete'
  findings: AgentFinding[]
  details: Record<string, unknown>
}

export interface AgentRun {
  id: string
  agent: AgentKey
  status: 'pending' | 'running' | 'succeeded' | 'failed' | 'incomplete'
  attempt: number
  output?: AgentOutput
  error?: string
  startedAt?: string
  completedAt?: string
}

export interface ReviewWorkflow {
  id: string
  caseId: string
  autonomyMode: AutonomyMode
  status: ReviewStatus
  createdAt: string
  updatedAt: string
  agentRuns: AgentRun[]
  recommendation: { outcome: Outcome; basis: string[]; createdAt: string } | null
  trace: Array<{ id: string; sequence: number; type: string; message: string; occurredAt: string; metadata?: Record<string, unknown> }>
}

export interface NewCaseInput {
  customerProfile: { customerType: 'individual' | 'company'; displayName: string; dateOfBirth?: string }
  identityDetails: { documentType: string; documentReference: string; issuingCountry: string; expiresOn?: string }
  addressDetails: { line1: string; city: string; region?: string; postalCode: string; country: string }
  employmentOrCompany: { relationshipType: 'employment' | 'company'; organizationName: string; roleOrBusinessPurpose: string }
  supportingDocuments: Array<{ documentType: string; fileName: string; provided: boolean; notes?: string }>
  riskIndicators: Array<{ category: string; level: 'low' | 'medium' | 'high'; description: string }>
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new Error('Cannot reach the API. Start the backend on port 4000, then retry.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'message' in payload
      ? String(payload.message)
      : 'The API request could not be completed.'
    throw new Error(message)
  }
  return payload as T
}

export const api = {
  async listCases(): Promise<OnboardingCase[]> {
    const result = await request<{ cases: OnboardingCase[] }>('/api/cases')
    return result.cases
  },
  async createCase(input: NewCaseInput): Promise<OnboardingCase> {
    const result = await request<{ case: OnboardingCase }>('/api/cases', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return result.case
  },
  async createReview(caseId: string, autonomyMode: AutonomyMode): Promise<ReviewWorkflow> {
    const result = await request<{ review: ReviewWorkflow }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ caseId, autonomyMode }),
    })
    return result.review
  },
  async approve(reviewId: string, approved: boolean): Promise<ReviewWorkflow> {
    const result = await request<{ review: ReviewWorkflow }>(`/api/reviews/${reviewId}/approval`, {
      method: 'POST',
      body: JSON.stringify({ approved }),
    })
    return result.review
  },
  async completeManualReview(reviewId: string): Promise<ReviewWorkflow> {
    const result = await request<{ review: ReviewWorkflow }>(`/api/reviews/${reviewId}/manual-review-completion`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    return result.review
  },
}
