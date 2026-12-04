import { useCallback, useEffect, useMemo, useState, type Dispatch, type FormEvent, type ReactNode, type SetStateAction } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  FileCheck2,
  FileText,
  Fingerprint,
  FlaskConical,
  LoaderCircle,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { api, type AgentKey, type AutonomyMode, type NewCaseInput, type OnboardingCase, type ReviewWorkflow } from './lib/api'
import './App.css'

type CaseFormState = {
  customerType: 'individual' | 'company'
  displayName: string
  dateOfBirth: string
  documentType: string
  documentReference: string
  issuingCountry: string
  expiresOn: string
  addressLine: string
  city: string
  region: string
  postalCode: string
  country: string
  relationshipType: 'employment' | 'company'
  organizationName: string
  roleOrBusinessPurpose: string
  supportingDocumentType: string
  supportingFileName: string
  supportingProvided: boolean
  supportingNotes: string
  riskCategory: string
  riskLevel: 'low' | 'medium' | 'high'
  riskDescription: string
}

const emptyForm: CaseFormState = {
  customerType: 'individual', displayName: '', dateOfBirth: '',
  documentType: '', documentReference: '', issuingCountry: '', expiresOn: '',
  addressLine: '', city: '', region: '', postalCode: '', country: '',
  relationshipType: 'employment', organizationName: '', roleOrBusinessPurpose: '',
  supportingDocumentType: '', supportingFileName: '', supportingProvided: true, supportingNotes: '',
  riskCategory: 'synthetic_sample_marker', riskLevel: 'low', riskDescription: 'Synthetic demonstration indicator; not a banking risk assessment.',
}

const agentLabels: Record<AgentKey, string> = {
  document_completeness: 'Document completeness',
  identity_consistency: 'Identity consistency',
  risk_indicator: 'Risk indicators',
  recommendation: 'Recommendation',
}

const workflowLabels: Record<string, string> = {
  workflow_created: 'Review queued',
  workflow_started: 'Supervisor started workflow',
  agent_started: 'Agent started',
  agent_completed: 'Agent completed',
  agent_failed: 'Agent failed',
  agent_incomplete: 'Agent returned incomplete output',
  recommendation_created: 'Recommendation created',
  awaiting_human_approval: 'Waiting for approval',
  awaiting_manual_review: 'Manual review required',
  recommendation_approved: 'Recommendation approved by reviewer',
  manual_review_required: 'Routed to manual review',
  manual_review_completed: 'Manual review completed',
  workflow_completed: 'Workflow completed',
  workflow_failed: 'Workflow stopped',
}

function App() {
  const [cases, setCases] = useState<OnboardingCase[]>([])
  const [selectedCaseId, setSelectedCaseId] = useState('')
  const [review, setReview] = useState<ReviewWorkflow | null>(null)
  const [autonomyMode, setAutonomyMode] = useState<AutonomyMode>('human_approval_required')
  const [showCaseForm, setShowCaseForm] = useState(false)
  const [form, setForm] = useState<CaseFormState>(emptyForm)
  const [loadingCases, setLoadingCases] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const selectedCase = useMemo(
    () => cases.find((item) => item.id === selectedCaseId) ?? null,
    [cases, selectedCaseId],
  )

  const refreshCases = useCallback(async () => {
    setLoadingCases(true)
    try {
      const items = await api.listCases()
      setCases(items)
      setSelectedCaseId((current) => items.some((item) => item.id === current) ? current : items[0]?.id ?? '')
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load synthetic cases.')
    } finally {
      setLoadingCases(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    api.listCases()
      .then((items) => {
        if (!active) return
        setCases(items)
        setSelectedCaseId(items[0]?.id ?? '')
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load synthetic cases.')
      })
      .finally(() => {
        if (active) setLoadingCases(false)
      })
    return () => { active = false }
  }, [])

  async function handleCreateCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setWorking(true)
    setError('')
    try {
      const input: NewCaseInput = {
        customerProfile: {
          customerType: form.customerType,
          displayName: form.displayName,
          ...(form.dateOfBirth ? { dateOfBirth: form.dateOfBirth } : {}),
        },
        identityDetails: {
          documentType: form.documentType,
          documentReference: form.documentReference,
          issuingCountry: form.issuingCountry,
          ...(form.expiresOn ? { expiresOn: form.expiresOn } : {}),
        },
        addressDetails: {
          line1: form.addressLine,
          city: form.city,
          ...(form.region ? { region: form.region } : {}),
          postalCode: form.postalCode,
          country: form.country,
        },
        employmentOrCompany: {
          relationshipType: form.relationshipType,
          organizationName: form.organizationName,
          roleOrBusinessPurpose: form.roleOrBusinessPurpose,
        },
        supportingDocuments: [{
          documentType: form.supportingDocumentType,
          fileName: form.supportingFileName,
          provided: form.supportingProvided,
          ...(form.supportingNotes ? { notes: form.supportingNotes } : {}),
        }],
        riskIndicators: [{ category: form.riskCategory, level: form.riskLevel, description: form.riskDescription }],
      }
      const created = await api.createCase(input)
      setCases((current) => [created, ...current])
      setSelectedCaseId(created.id)
      setReview(null)
      setShowCaseForm(false)
      setForm(emptyForm)
      setNotice('Synthetic case created and selected.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create the synthetic case.')
    } finally {
      setWorking(false)
    }
  }

  async function startReview() {
    if (!selectedCase) return
    setWorking(true)
    setError('')
    setNotice('')
    try {
      const result = await api.createReview(selectedCase.id, autonomyMode)
      setReview(result)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to start the review.')
    } finally {
      setWorking(false)
    }
  }

  async function approveRecommendation(approved: boolean) {
    if (!review) return
    setWorking(true)
    setError('')
    try {
      const result = await api.approve(review.id, approved)
      setReview(result)
      setNotice(approved ? 'Recommendation sign-off recorded. No banking action was executed.' : 'Recommendation routed to manual review.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to record the reviewer decision.')
    } finally {
      setWorking(false)
    }
  }

  async function completeManualReview() {
    if (!review) return
    setWorking(true)
    setError('')
    try {
      const result = await api.completeManualReview(review.id)
      setReview(result)
      setNotice('Manual review completion recorded. No banking action was executed.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to complete manual review.')
    } finally {
      setWorking(false)
    }
  }

  const caseInitial = selectedCase?.customerProfile.displayName.slice(0, 1).toUpperCase() ?? '—'

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Casework home">
          <span className="brand-mark"><ShieldCheck size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">casework<span>.</span></span>
        </a>
        <div className="topbar-center"><span className="environment-dot" /> Synthetic review environment</div>
        <div className="topbar-right"><span className="avatar">AR</span><span className="reviewer-label">Analyst review</span><ChevronDown size={15} /></div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-label">Workspace</div>
          <button className="nav-item nav-item-active" type="button"><FileCheck2 size={17} /> Onboarding reviews <span className="nav-count">{cases.length}</span></button>
          <div className="sidebar-divider" />
          <div className="sidebar-section-heading"><span>Cases</span><button className="icon-button" onClick={() => setShowCaseForm(true)} title="Create synthetic case" type="button"><Plus size={16} /></button></div>
          <div className="case-list">
            {loadingCases ? <div className="sidebar-loading"><LoaderCircle size={15} className="spin" /> Loading cases</div> : cases.map((item, index) => (
              <button key={item.id} className={`case-nav ${selectedCaseId === item.id ? 'case-nav-selected' : ''}`} onClick={() => { setSelectedCaseId(item.id); setReview(null); setNotice(''); setError('') }} type="button">
                <span className={`case-avatar case-avatar-${index % 4}`}>{item.customerProfile.displayName.slice(0, 1).toUpperCase()}</span>
                <span className="case-nav-copy"><strong>{item.customerProfile.displayName}</strong><small>{item.customerProfile.customerType === 'company' ? 'Company' : 'Individual'} · {item.addressDetails.country}</small></span>
                {selectedCaseId === item.id && <span className="selected-dot" />}
              </button>
            ))}
            {!loadingCases && cases.length === 0 && <p className="empty-sidebar">No cases yet. Create a synthetic case to begin.</p>}
          </div>
          <button className="new-case-link" type="button" onClick={() => setShowCaseForm(true)}><Plus size={15} /> New synthetic case</button>
          <div className="sidebar-bottom">
            <div className="privacy-card"><FlaskConical size={16} /><div><strong>Demo data only</strong><span>Never enter real customer information.</span></div></div>
            <div className="sidebar-user"><span className="avatar avatar-small">AR</span><div><strong>Assessment reviewer</strong><span>Local workspace</span></div><ChevronDown size={15} /></div>
          </div>
        </aside>

        <main className="main-content" id="home">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span>ONBOARDING</span><span className="eyebrow-slash">/</span><span>CASE REVIEW</span></div>
              <h1>Case review</h1>
              <p className="page-subtitle">Review synthetic onboarding details with supervised agent assistance.</p>
            </div>
            <button type="button" className="button button-secondary refresh-button" onClick={() => void refreshCases()} disabled={loadingCases}><RefreshCw size={15} className={loadingCases ? 'spin' : ''} /> Refresh cases</button>
          </div>

          {error && <div className="alert alert-error" role="alert"><CircleAlert size={18} /><span>{error}</span><button type="button" className="alert-dismiss" onClick={() => setError('')} aria-label="Dismiss"><X size={15} /></button></div>}
          {notice && <div className="alert alert-success" role="status"><CheckCircle2 size={18} /><span>{notice}</span><button type="button" className="alert-dismiss" onClick={() => setNotice('')} aria-label="Dismiss"><X size={15} /></button></div>}

          {!selectedCase && !loadingCases ? (
            <section className="empty-state"><span className="empty-icon"><FileText size={25} /></span><h2>No onboarding case selected</h2><p>Create a synthetic case or wait for sample cases to load.</p><button className="button button-primary" type="button" onClick={() => setShowCaseForm(true)}><Plus size={16} /> Create a synthetic case</button></section>
          ) : selectedCase && (
            <>
              <section className="case-banner">
                <div className="case-banner-main">
                  <span className="case-avatar case-avatar-large">{caseInitial}</span>
                  <div className="case-banner-copy"><div className="case-title-line"><h2>{selectedCase.customerProfile.displayName}</h2><span className="synthetic-tag"><FlaskConical size={12} /> SYNTHETIC</span></div><p>{selectedCase.customerProfile.customerType === 'company' ? 'Company onboarding' : 'Individual onboarding'} <span className="meta-dot">·</span> Case <span className="case-id">{selectedCase.id.slice(0, 8).toUpperCase()}</span></p></div>
                </div>
                <div className="case-banner-actions">
                  <label className="mode-select-label" htmlFor="autonomy-mode">AUTONOMY MODE</label>
                  <select id="autonomy-mode" className="mode-select" value={autonomyMode} onChange={(event) => setAutonomyMode(event.target.value as AutonomyMode)} disabled={working}>
                    <option value="human_approval_required">Human approval required</option>
                    <option value="human_review_on_exception">Review on exception</option>
                  </select>
                  <button type="button" className="button button-primary run-button" onClick={() => void startReview()} disabled={working}>
                    {working ? <LoaderCircle size={16} className="spin" /> : <Sparkles size={16} />}
                    {working ? 'Working…' : 'Run case review'}
                    {!working && <ArrowRight size={15} />}
                  </button>
                </div>
              </section>

              <section className="summary-strip" aria-label="Case summary">
                <SummaryItem icon={<UserRound size={16} />} label="CUSTOMER TYPE" value={selectedCase.customerProfile.customerType === 'company' ? 'Company' : 'Individual'} />
                <SummaryItem icon={<Fingerprint size={16} />} label="IDENTITY DOCUMENT" value={selectedCase.identityDetails.documentType.replaceAll('_', ' ')} />
                <SummaryItem icon={<MapPin size={16} />} label="ADDRESS COUNTRY" value={selectedCase.addressDetails.country} />
                <SummaryItem icon={<Building2 size={16} />} label="ORGANIZATION" value={selectedCase.employmentOrCompany.organizationName} />
              </section>

              <div className="content-grid">
                <div className="left-column">
                  <section className="panel case-details-panel">
                    <div className="panel-heading"><div><span className="panel-kicker">CASE FILE</span><h3>Onboarding details</h3></div><span className="detail-count"><Check size={13} /> 6 sections</span></div>
                    <div className="detail-sections">
                      <DetailSection icon={<UserRound size={16} />} title="Customer profile" rows={[
                        ['Customer name', selectedCase.customerProfile.displayName], ['Customer type', selectedCase.customerProfile.customerType], ['Date of birth', selectedCase.customerProfile.dateOfBirth ?? 'Not provided'],
                      ]} />
                      <DetailSection icon={<Fingerprint size={16} />} title="Identity details" rows={[
                        ['Document type', selectedCase.identityDetails.documentType.replaceAll('_', ' ')], ['Reference', selectedCase.identityDetails.documentReference], ['Issuing country', selectedCase.identityDetails.issuingCountry], ['Expires', selectedCase.identityDetails.expiresOn ?? 'Not provided'],
                      ]} />
                      <DetailSection icon={<MapPin size={16} />} title="Address details" rows={[
                        ['Address', selectedCase.addressDetails.line1], ['City / region', [selectedCase.addressDetails.city, selectedCase.addressDetails.region].filter(Boolean).join(', ')], ['Postal code', selectedCase.addressDetails.postalCode], ['Country', selectedCase.addressDetails.country],
                      ]} />
                      <DetailSection icon={<Building2 size={16} />} title="Employment / company" rows={[
                        ['Relationship', selectedCase.employmentOrCompany.relationshipType], ['Organization', selectedCase.employmentOrCompany.organizationName], ['Role / purpose', selectedCase.employmentOrCompany.roleOrBusinessPurpose],
                      ]} />
                      <div className="detail-section detail-section-block">
                        <div className="section-title"><span className="section-icon"><FileText size={16} /></span><h4>Supporting documents</h4><span className="section-badge">{selectedCase.supportingDocuments.length}</span></div>
                        {selectedCase.supportingDocuments.length ? <div className="document-list">{selectedCase.supportingDocuments.map((document) => <div className="document-row" key={document.id}><span className="document-icon"><FileText size={15} /></span><div className="document-copy"><strong>{document.documentType.replaceAll('_', ' ')}</strong><small>{document.fileName}</small></div><span className={`provided-badge ${document.provided ? 'provided' : 'missing'}`}>{document.provided ? 'Provided' : 'Missing'}</span></div>)}</div> : <p className="no-data">No supporting documents listed.</p>}
                      </div>
                      <div className="detail-section detail-section-block last-section">
                        <div className="section-title"><span className="section-icon"><Activity size={16} /></span><h4>Basic risk indicators</h4><span className="section-badge">{selectedCase.riskIndicators.length}</span></div>
                        {selectedCase.riskIndicators.length ? <div className="risk-list">{selectedCase.riskIndicators.map((indicator) => <div className="risk-row" key={indicator.id}><span className={`risk-dot risk-${indicator.level}`} /><div className="risk-copy"><strong>{indicator.category.replaceAll('_', ' ')}</strong><small>{indicator.description}</small></div><span className={`risk-level risk-level-${indicator.level}`}>{indicator.level}</span></div>)}</div> : <p className="no-data">No risk indicators supplied.</p>}
                      </div>
                    </div>
                  </section>

                  {review ? <AgentFindings review={review} /> : <section className="panel awaiting-panel"><div className="awaiting-icon"><Sparkles size={19} /></div><div><h3>Ready for supervised review</h3><p>Start the workflow to view typed findings from each specialist agent and a consolidated recommendation.</p></div><ArrowDownRight size={19} className="awaiting-arrow" /></section>}
                </div>

                <aside className="right-column">
                  <RecommendationPanel review={review} working={working} onApprove={() => void approveRecommendation(true)} onDecline={() => void approveRecommendation(false)} onCompleteManual={() => void completeManualReview()} />
                  <TracePanel review={review} />
                  <div className="safety-note"><ShieldCheck size={17} /><div><strong>Recommendation only</strong><p>Agent output is a synthetic recommendation for review. It does not execute banking actions or establish identity.</p></div></div>
                </aside>
              </div>
            </>
          )}
          <footer className="page-footer"><span>Casework <span className="footer-separator">·</span> Multi-agent onboarding case reviewer</span><span><span className="footer-green-dot" /> Synthetic data environment</span></footer>
        </main>
      </div>

      {showCaseForm && <CreateCaseModal form={form} setForm={setForm} working={working} onClose={() => setShowCaseForm(false)} onSubmit={handleCreateCase} />}
    </div>
  )
}

function SummaryItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="summary-item"><span className="summary-icon">{icon}</span><div><span className="summary-label">{label}</span><strong>{value}</strong></div></div>
}

function DetailSection({ icon, title, rows }: { icon: ReactNode; title: string; rows: Array<[string, string]> }) {
  return <div className="detail-section"><div className="section-title"><span className="section-icon">{icon}</span><h4>{title}</h4></div><dl className="detail-rows">{rows.map(([label, value]) => <div className="detail-row" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
}

function AgentFindings({ review }: { review: ReviewWorkflow }) {
  return <section className="panel agent-panel">
    <div className="panel-heading"><div><span className="panel-kicker">SPECIALIST AGENTS</span><h3>Agent findings</h3></div><span className="run-count">{review.agentRuns.length} runs</span></div>
    <div className="agent-list">{review.agentRuns.map((run, index) => <article className="agent-item" key={run.id}>
      <div className="agent-step"><span className={`step-node ${run.status === 'succeeded' ? 'step-done' : run.status === 'failed' || run.status === 'incomplete' ? 'step-error' : ''}`}>{run.status === 'succeeded' ? <Check size={13} /> : index + 1}</span>{index < review.agentRuns.length - 1 && <span className="step-line" />}</div>
      <div className="agent-content"><div className="agent-title-row"><h4>{agentLabels[run.agent]}</h4><span className={`agent-status agent-status-${run.status}`}>{run.status}</span><span className="attempt-label">Attempt {run.attempt}</span></div>
        {run.output ? <><p className="agent-summary">{run.output.summary}</p>{run.output.findings.length > 0 && <ul className="finding-list">{run.output.findings.map((finding, findingIndex) => <li className={`finding finding-${finding.severity}`} key={`${finding.code}-${findingIndex}`}><span className="finding-marker" /> <span>{finding.message}</span></li>)}</ul>}</> : run.error ? <p className="agent-error"><CircleAlert size={14} /> {run.error}</p> : <p className="agent-summary">No result was returned.</p>}
      </div>
    </article>)}</div>
  </section>
}

function RecommendationPanel({ review, working, onApprove, onDecline, onCompleteManual }: { review: ReviewWorkflow | null; working: boolean; onApprove: () => void; onDecline: () => void; onCompleteManual: () => void }) {
  const recommendation = review?.recommendation
  const outcome = recommendation?.outcome
  const outcomeLabel = outcome === 'approve' ? 'Approve' : outcome === 'reject' ? 'Reject' : outcome === 'refer_for_manual_review' ? 'Refer for review' : 'Pending'
  return <section className="panel recommendation-panel">
    <div className="panel-heading"><div><span className="panel-kicker">CONSOLIDATED OUTCOME</span><h3>Recommendation</h3></div><span className="recommendation-spark"><Sparkles size={16} /></span></div>
    {!review ? <div className="recommendation-empty"><span className="recommendation-empty-icon"><Clock3 size={21} /></span><strong>Awaiting case review</strong><p>Run a review to see the consolidated recommendation.</p></div> : <>
      <div className={`outcome-card outcome-${outcome ?? 'pending'}`}>
        <span className="outcome-icon">{outcome === 'approve' ? <BadgeCheck size={22} /> : outcome === 'refer_for_manual_review' ? <CircleAlert size={21} /> : outcome === 'reject' ? <X size={21} /> : <Clock3 size={21} />}</span>
        <div><span className="outcome-overline">SYNTHETIC DEMO RECOMMENDATION</span><strong>{outcomeLabel}</strong></div>
      </div>
      <div className="recommendation-state"><span className={`status-pip status-${review.status}`} />{formatStatus(review.status)}</div>
      {recommendation && <div className="basis-block"><h4>Basis for recommendation</h4><ul>{recommendation.basis.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul></div>}
      {review.status === 'awaiting_human_approval' && <div className="review-action-block"><p>Review the findings, then record your sign-off.</p><button className="button button-primary full-button" type="button" onClick={onApprove} disabled={working}><Check size={15} /> Approve recommendation</button><button className="button button-secondary full-button" type="button" onClick={onDecline} disabled={working}><ArrowRight size={15} /> Send to manual review</button></div>}
      {review.status === 'awaiting_manual_review' && <div className="review-action-block"><div className="manual-review-callout"><CircleAlert size={15} /><span>Human review is required before this workflow can be closed.</span></div><button className="button button-primary full-button" type="button" onClick={onCompleteManual} disabled={working}><Check size={15} /> Mark manual review complete</button></div>}
      {review.status === 'completed' && <div className="completed-note"><CheckCircle2 size={15} /><span>Review record completed. No banking action was executed.</span></div>}
      {review.status === 'failed' && <div className="manual-review-callout"><CircleAlert size={15} /><span>Workflow ended in a terminal failure state. Review the trace and agent runs.</span></div>}
    </>}
  </section>
}

function TracePanel({ review }: { review: ReviewWorkflow | null }) {
  return <section className="panel trace-panel">
    <div className="panel-heading"><div><span className="panel-kicker">AUDIT TRAIL</span><h3>Execution trace</h3></div>{review && <span className="trace-count">{review.trace.length} events</span>}</div>
    {!review ? <div className="trace-empty">Events will appear here in workflow order.</div> : review.trace.length === 0 ? <div className="trace-empty">No workflow events recorded.</div> : <ol className="trace-list">{review.trace.map((event) => <li className="trace-event" key={event.id}><span className="trace-marker"><span /></span><div className="trace-event-copy"><strong>{workflowLabels[event.type] ?? event.type.replaceAll('_', ' ')}</strong><p>{event.message}</p><time>{formatTime(event.occurredAt)}</time></div></li>)}</ol>}
  </section>
}

function CreateCaseModal({ form, setForm, working, onClose, onSubmit }: { form: CaseFormState; setForm: Dispatch<SetStateAction<CaseFormState>>; working: boolean; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  function update<K extends keyof CaseFormState>(key: K, value: CaseFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="case-modal" role="dialog" aria-modal="true" aria-labelledby="create-case-title">
      <div className="modal-header"><div><span className="panel-kicker">SYNTHETIC DATA ONLY</span><h2 id="create-case-title">Create onboarding case</h2><p>Enter fictional details for a demonstration case.</p></div><button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
      <form onSubmit={onSubmit} className="case-form">
        <div className="form-section-title"><span>01</span><h3>Customer profile</h3></div>
        <div className="form-grid"><Field label="Customer type"><select value={form.customerType} onChange={(event) => update('customerType', event.target.value as CaseFormState['customerType'])}><option value="individual">Individual</option><option value="company">Company</option></select></Field><Field label="Display name"><input required value={form.displayName} onChange={(event) => update('displayName', event.target.value)} placeholder="Example Person Beta" /></Field><Field label="Date of birth (optional)"><input type="date" value={form.dateOfBirth} onChange={(event) => update('dateOfBirth', event.target.value)} /></Field></div>
        <div className="form-section-title"><span>02</span><h3>Identity details</h3></div>
        <div className="form-grid"><Field label="Document type"><input required value={form.documentType} onChange={(event) => update('documentType', event.target.value)} placeholder="synthetic_identity_card" /></Field><Field label="Document reference"><input required value={form.documentReference} onChange={(event) => update('documentReference', event.target.value)} placeholder="SYN-ID-0002" /></Field><Field label="Issuing country"><input required value={form.issuingCountry} onChange={(event) => update('issuingCountry', event.target.value)} placeholder="Exampleland" /></Field><Field label="Expiry date (optional)"><input type="date" value={form.expiresOn} onChange={(event) => update('expiresOn', event.target.value)} /></Field></div>
        <div className="form-section-title"><span>03</span><h3>Address details</h3></div>
        <div className="form-grid"><Field label="Address line"><input required value={form.addressLine} onChange={(event) => update('addressLine', event.target.value)} placeholder="200 Sample Road" /></Field><Field label="City"><input required value={form.city} onChange={(event) => update('city', event.target.value)} placeholder="Sampletown" /></Field><Field label="Region (optional)"><input value={form.region} onChange={(event) => update('region', event.target.value)} placeholder="Example Region" /></Field><Field label="Postal code"><input required value={form.postalCode} onChange={(event) => update('postalCode', event.target.value)} placeholder="EX0 0BB" /></Field><Field label="Country"><input required value={form.country} onChange={(event) => update('country', event.target.value)} placeholder="Exampleland" /></Field></div>
        <div className="form-section-title"><span>04</span><h3>Employment / company</h3></div>
        <div className="form-grid"><Field label="Relationship type"><select value={form.relationshipType} onChange={(event) => update('relationshipType', event.target.value as CaseFormState['relationshipType'])}><option value="employment">Employment</option><option value="company">Company</option></select></Field><Field label="Organization name"><input required value={form.organizationName} onChange={(event) => update('organizationName', event.target.value)} placeholder="Synthetic Sample Works" /></Field><Field label="Role / business purpose"><input required value={form.roleOrBusinessPurpose} onChange={(event) => update('roleOrBusinessPurpose', event.target.value)} placeholder="Example operations analyst" /></Field></div>
        <div className="form-section-title"><span>05</span><h3>Supporting document information</h3></div>
        <div className="form-grid"><Field label="Document type"><input required value={form.supportingDocumentType} onChange={(event) => update('supportingDocumentType', event.target.value)} placeholder="synthetic_address_document" /></Field><Field label="File name (metadata only)"><input required value={form.supportingFileName} onChange={(event) => update('supportingFileName', event.target.value)} placeholder="synthetic-address-beta.txt" /></Field><Field label="Notes (optional)"><input value={form.supportingNotes} onChange={(event) => update('supportingNotes', event.target.value)} placeholder="Synthetic metadata only" /></Field><label className="checkbox-field"><input type="checkbox" checked={form.supportingProvided} onChange={(event) => update('supportingProvided', event.target.checked)} /><span>Document marked as provided</span></label></div>
        <div className="form-section-title"><span>06</span><h3>Basic risk indicator</h3></div>
        <div className="form-grid"><Field label="Category"><input required value={form.riskCategory} onChange={(event) => update('riskCategory', event.target.value)} /></Field><Field label="Level"><select value={form.riskLevel} onChange={(event) => update('riskLevel', event.target.value as CaseFormState['riskLevel'])}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></Field><Field label="Description"><input required value={form.riskDescription} onChange={(event) => update('riskDescription', event.target.value)} /></Field></div>
        <div className="modal-footer"><span><FlaskConical size={14} /> Use fictional data only</span><div><button type="button" className="button button-secondary" onClick={onClose} disabled={working}>Cancel</button><button type="submit" className="button button-primary" disabled={working}>{working ? <LoaderCircle size={15} className="spin" /> : <Plus size={15} />} Create synthetic case</button></div></div>
      </form>
    </section>
  </div>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="form-field"><span>{label}</span>{children}</label>
}

function formatStatus(status: string) {
  const labels: Record<string, string> = {
    queued: 'Queued', running: 'In progress', awaiting_human_approval: 'Awaiting your approval', awaiting_manual_review: 'Awaiting manual review', completed: 'Completed', failed: 'Failed',
  }
  return labels[status] ?? status.replaceAll('_', ' ')
}

function formatTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default App
