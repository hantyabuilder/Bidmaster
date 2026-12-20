export type RequirementCategory =
  | "scope_of_work"
  | "timeline"
  | "technical_qualification"
  | "administrative_doc"
  | "evaluation_criteria";

export interface ParsedRequirement {
  id: string;
  category: RequirementCategory;
  title: string;
  description: string;
  priority: "wajib" | "nilai_tambah";
  sourceExcerpt: string;
}

export interface CriticalDeadline {
  milestone: string;
  dateOrWindow: string;
  notes: string;
}

export interface ParserOutput {
  projectTitle: string;
  clientName: string;
  projectCategory: string;
  executiveSummary: string;
  estimatedDurationText: string;
  requirements: ParsedRequirement[];
  criticalDeadlines: CriticalDeadline[];
  potentialAmbiguities: string[];
}

export interface TeamRoleEstimate {
  role: string;
  qty: number;
  durationMonths: number;
  ratePerMonth: number;
  subtotal: number;
  justification: string;
}

export interface InfrastructureEstimate {
  item: string;
  category: string;
  qty: number;
  unit: string;
  unitCost: number;
  subtotal: number;
  notes: string;
}

export interface WbsPhase {
  phaseCode: string;
  phaseName: string;
  weekStart: number;
  weekEnd: number;
  durationWeeks: number;
  effortManDays: number;
  deliverables: string[];
  keyMilestone: string;
}

export interface FinancialSummary {
  laborCost: number;
  infraCost: number;
  directCost: number;
  contingencyPercent: number;
  contingencyAmount: number;
  subtotalBeforeMargin: number;
  marginPercent: number;
  marginAmount: number;
  totalBeforeTax: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
}

export interface EstimatorOutput {
  currency: string;
  summary: string;
  totalDurationWeeks: number;
  totalManDays: number;
  assumptions: string[];
  teamRoles: TeamRoleEstimate[];
  infrastructureItems: InfrastructureEstimate[];
  wbsPhases: WbsPhase[];
  pricingStrategyNotes: string;
  financialSummary: FinancialSummary;
}

export interface ProposalOutput {
  markdown: string;
  wordCount: number;
  readingTimeMinutes: number;
}

export type ComplianceStatus = "terpenuhi" | "sebagian" | "belum";
export type SeverityLevel = "tinggi" | "sedang" | "rendah";

export interface ComplianceCheckItem {
  reqId: string;
  requirement: string;
  status: ComplianceStatus;
  evidence: string;
  actionNeeded: string;
}

export interface UnmitigatedRisk {
  risk: string;
  severity: SeverityLevel;
  impact: string;
  mitigation: string;
}

export interface CompetitivenessSuggestion {
  title: string;
  priority: SeverityLevel;
  recommendation: string;
  expectedImpact: string;
}

export interface AuditorOutput {
  executiveVerdict: string;
  winRatePercentage: number;
  readinessTier: "siap_ajukan" | "perlu_revisi_minor" | "perlu_revisi_mayor";
  coverageSummary: string;
  adminComplianceChecklist: ComplianceCheckItem[];
  technicalComplianceChecklist: ComplianceCheckItem[];
  unmitigatedRisks: UnmitigatedRisk[];
  competitivenessSuggestions: CompetitivenessSuggestion[];
  budgetAuditNotes: string;
}

export type AgentKey = "parser" | "estimator" | "proposal" | "auditor";
export type AgentStatus = "idle" | "running" | "done" | "error";

export interface AgentRunState {
  status: AgentStatus;
  error: string | null;
  durationMs: number | null;
}

export interface TenderSample {
  id: string;
  label: string;
  sector: string;
  torText: string;
  companyProfile: string;
  targetMarginPercent: number;
  budgetCeiling: string;
}

export interface SavedWorkspace {
  torText: string;
  companyProfile: string;
  targetMarginPercent: number;
  budgetCeiling: string;
  activeTab: AgentKey;
  checkedRequirementIds: string[];
  parserOutput: ParserOutput | null;
  estimatorOutput: EstimatorOutput | null;
  proposalOutput: ProposalOutput | null;
  auditorOutput: AuditorOutput | null;
  lastSavedAt: string;
}
