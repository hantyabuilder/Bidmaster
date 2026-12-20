import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  Play,
  RotateCw,
} from "lucide-react";
import { AgentStepper } from "./components/AgentStepper";
import { AuditorView } from "./components/AuditorView";
import { EstimatorView } from "./components/EstimatorView";
import { InputPanel } from "./components/InputPanel";
import { ParserView } from "./components/ParserView";
import { ProposalView } from "./components/ProposalView";
import { TENDER_SAMPLES } from "./data/samples";
import type {
  AgentKey,
  AgentRunState,
  AuditorOutput,
  EstimatorOutput,
  ParserOutput,
  ProposalOutput,
  SavedWorkspace,
  TenderSample,
} from "./types/tender";
import {
  buildFullPackageMarkdown,
  downloadTextFile,
  sanitizeSlug,
} from "./utils/exportPackage";

const STORAGE_KEY = "bidmaster_studio_v1";

const INITIAL_AGENT_STATES: Record<AgentKey, AgentRunState> = {
  parser: { status: "idle", error: null, durationMs: null },
  estimator: { status: "idle", error: null, durationMs: null },
  proposal: { status: "idle", error: null, durationMs: null },
  auditor: { status: "idle", error: null, durationMs: null },
};

const AGENT_DESCRIPTIONS: Record<AgentKey, { title: string; detail: string }> = {
  parser: {
    title: "Agen 1 sedang membedah syarat tender...",
    detail:
      "Mengekstrak ruang lingkup pekerjaan, tenggat waktu, kualifikasi teknis, dokumen administratif wajib, dan kriteria evaluasi.",
  },
  estimator: {
    title: "Agen 2 sedang menghitung kebutuhan tim & RAB...",
    detail:
      "Menyusun struktur tenaga ahli, komponen infrastruktur, jadwal Work Breakdown Structure (WBS), margin sehat, dan PPN 11%.",
  },
  proposal: {
    title: "Agen 3 sedang menyusun draf proposal teknis...",
    detail:
      "Menulis proposal penawaran formal dalam Bahasa Indonesia yang menjawab syarat Agen 1 dan selaras dengan RAB serta WBS Agen 2.",
  },
  auditor: {
    title: "Agen 4 sedang mengaudit kepatuhan & peluang menang...",
    detail:
      "Memeriksa kelengkapan jawaban atas seluruh persyaratan wajib, memetakan risiko belum termitigasi, dan merumuskan saran daya saing.",
  },
};

function loadSavedWorkspace(): SavedWorkspace | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedWorkspace;
  } catch {
    return null;
  }
}

export default function App() {
  const defaultSample = TENDER_SAMPLES[0];
  const saved = useRef<SavedWorkspace | null>(loadSavedWorkspace());

  const [torText, setTorText] = useState<string>(
    saved.current?.torText ?? defaultSample.torText
  );
  const [companyProfile, setCompanyProfile] = useState<string>(
    saved.current?.companyProfile ?? defaultSample.companyProfile
  );
  const [targetMarginPercent, setTargetMarginPercent] = useState<number>(
    saved.current?.targetMarginPercent ?? defaultSample.targetMarginPercent
  );
  const [budgetCeiling, setBudgetCeiling] = useState<string>(
    saved.current?.budgetCeiling ?? defaultSample.budgetCeiling
  );
  const [activeSampleId, setActiveSampleId] = useState<string | null>(
    saved.current ? null : defaultSample.id
  );
  const [activeTab, setActiveTab] = useState<AgentKey>(
    saved.current?.activeTab ?? "parser"
  );
  const [checkedRequirementIds, setCheckedRequirementIds] = useState<string[]>(
    saved.current?.checkedRequirementIds ?? []
  );

  const [parserOutput, setParserOutput] = useState<ParserOutput | null>(
    saved.current?.parserOutput ?? null
  );
  const [estimatorOutput, setEstimatorOutput] = useState<EstimatorOutput | null>(
    saved.current?.estimatorOutput ?? null
  );
  const [proposalOutput, setProposalOutput] = useState<ProposalOutput | null>(
    saved.current?.proposalOutput ?? null
  );
  const [auditorOutput, setAuditorOutput] = useState<AuditorOutput | null>(
    saved.current?.auditorOutput ?? null
  );

  const [agentStates, setAgentStates] = useState<Record<AgentKey, AgentRunState>>(() => ({
    parser: {
      status: saved.current?.parserOutput ? "done" : "idle",
      error: null,
      durationMs: null,
    },
    estimator: {
      status: saved.current?.estimatorOutput ? "done" : "idle",
      error: null,
      durationMs: null,
    },
    proposal: {
      status: saved.current?.proposalOutput ? "done" : "idle",
      error: null,
      durationMs: null,
    },
    auditor: {
      status: saved.current?.auditorOutput ? "done" : "idle",
      error: null,
      durationMs: null,
    },
  }));

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isPipelineRunning, setIsPipelineRunning] = useState<boolean>(false);
  const [copiedProposal, setCopiedProposal] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  const abortRef = useRef<AbortController | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      const payload: SavedWorkspace = {
        torText,
        companyProfile,
        targetMarginPercent,
        budgetCeiling,
        activeTab,
        checkedRequirementIds,
        parserOutput,
        estimatorOutput,
        proposalOutput,
        auditorOutput,
        lastSavedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [
    torText,
    companyProfile,
    targetMarginPercent,
    budgetCeiling,
    activeTab,
    checkedRequirementIds,
    parserOutput,
    estimatorOutput,
    proposalOutput,
    auditorOutput,
  ]);

  // Live elapsed timer while an agent is running
  useEffect(() => {
    if (!isPipelineRunning) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [isPipelineRunning]);

  const setAgentStatus = useCallback((key: AgentKey, next: AgentRunState) => {
    setAgentStates((prev) => ({ ...prev, [key]: next }));
  }, []);

  const callAgentEndpoint = useCallback(
    async <T,>(
      endpoint: string,
      body: Record<string, unknown>,
      signal: AbortSignal
    ): Promise<T> => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: T;
        error?: string;
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error || `Gagal memproses respons server (${res.status}).`);
      }
      return json.data;
    },
    []
  );

  const validateInputs = useCallback((): boolean => {
    if (torText.trim().length < 40) {
      setValidationError(
        "Isi Dokumen TOR / Spesifikasi Proyek minimal 40 karakter sebelum menjalankan agen."
      );
      return false;
    }
    if (companyProfile.trim().length < 20) {
      setValidationError(
        "Profil & Keunggulan Perusahaan minimal 20 karakter agar proposal relevan dengan kapasitas Anda."
      );
      return false;
    }
    setValidationError(null);
    return true;
  }, [torText, companyProfile]);

  const handleRunFrom = useCallback(
    async (startAgent: AgentKey) => {
      if (!validateInputs()) return;
      if (isPipelineRunning) return;

      const controller = new AbortController();
      abortRef.current = controller;
      setIsPipelineRunning(true);

      const basePayload = {
        torText: torText.trim(),
        companyProfile: companyProfile.trim(),
        targetMarginPercent,
        budgetCeiling: budgetCeiling.trim(),
      };

      const order: AgentKey[] = ["parser", "estimator", "proposal", "auditor"];
      const startIndex = order.indexOf(startAgent);
      const isSingleRerun =
        startAgent !== "parser" &&
        ((startAgent === "estimator" && !proposalOutput && !auditorOutput) ||
          (startAgent === "proposal" && !auditorOutput) ||
          startAgent === "auditor");

      let currentParser = parserOutput;
      let currentEstimator = estimatorOutput;
      let currentProposal = proposalOutput;

      // Clear downstream outputs if rerunning from earlier step
      if (startAgent === "parser") {
        currentParser = null;
        currentEstimator = null;
        currentProposal = null;
        setParserOutput(null);
        setEstimatorOutput(null);
        setProposalOutput(null);
        setAuditorOutput(null);
        setCheckedRequirementIds([]);
        setAgentStates(INITIAL_AGENT_STATES);
      } else if (startAgent === "estimator") {
        currentEstimator = null;
        currentProposal = null;
        setEstimatorOutput(null);
        setProposalOutput(null);
        setAuditorOutput(null);
        setAgentStates((prev) => ({
          ...prev,
          estimator: { status: "idle", error: null, durationMs: null },
          proposal: { status: "idle", error: null, durationMs: null },
          auditor: { status: "idle", error: null, durationMs: null },
        }));
      } else if (startAgent === "proposal") {
        currentProposal = null;
        setProposalOutput(null);
        setAuditorOutput(null);
        setAgentStates((prev) => ({
          ...prev,
          proposal: { status: "idle", error: null, durationMs: null },
          auditor: { status: "idle", error: null, durationMs: null },
        }));
      } else if (startAgent === "auditor") {
        setAuditorOutput(null);
        setAgentStates((prev) => ({
          ...prev,
          auditor: { status: "idle", error: null, durationMs: null },
        }));
      }

      const stepsToRun = isSingleRerun ? [startAgent] : order.slice(startIndex);
      if (window.innerWidth < 1280) {
        workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      try {
        for (const step of stepsToRun) {
          if (controller.signal.aborted) break;
          setActiveTab(step);
          const startedAt = Date.now();
          setAgentStatus(step, { status: "running", error: null, durationMs: null });

          try {
            if (step === "parser") {
              const data = await callAgentEndpoint<ParserOutput>(
                "/api/agents/parser",
                basePayload,
                controller.signal
              );
              currentParser = data;
              setParserOutput(data);
              setAgentStatus("parser", {
                status: "done",
                error: null,
                durationMs: Date.now() - startedAt,
              });
            } else if (step === "estimator") {
              if (!currentParser) throw new Error("Hasil Agen 1 diperlukan.");
              const data = await callAgentEndpoint<EstimatorOutput>(
                "/api/agents/estimator",
                { ...basePayload, parserOutput: currentParser },
                controller.signal
              );
              currentEstimator = data;
              setEstimatorOutput(data);
              setAgentStatus("estimator", {
                status: "done",
                error: null,
                durationMs: Date.now() - startedAt,
              });
            } else if (step === "proposal") {
              if (!currentParser || !currentEstimator) {
                throw new Error("Hasil Agen 1 dan Agen 2 diperlukan.");
              }
              const data = await callAgentEndpoint<ProposalOutput>(
                "/api/agents/proposal",
                {
                  ...basePayload,
                  parserOutput: currentParser,
                  estimatorOutput: currentEstimator,
                },
                controller.signal
              );
              currentProposal = data;
              setProposalOutput(data);
              setAgentStatus("proposal", {
                status: "done",
                error: null,
                durationMs: Date.now() - startedAt,
              });
            } else if (step === "auditor") {
              if (!currentParser || !currentEstimator || !currentProposal) {
                throw new Error("Hasil Agen 1, Agen 2, dan Agen 3 diperlukan.");
              }
              const data = await callAgentEndpoint<AuditorOutput>(
                "/api/agents/auditor",
                {
                  ...basePayload,
                  parserOutput: currentParser,
                  estimatorOutput: currentEstimator,
                  proposalMarkdown: currentProposal.markdown,
                },
                controller.signal
              );
              setAuditorOutput(data);
              setAgentStatus("auditor", {
                status: "done",
                error: null,
                durationMs: Date.now() - startedAt,
              });
            }
          } catch (err) {
            if (controller.signal.aborted) {
              setAgentStatus(step, { status: "idle", error: null, durationMs: null });
              break;
            }
            const msg =
              err instanceof Error
                ? err.message
                : "Terjadi kesalahan saat menghubungi agen AI.";
            setAgentStatus(step, {
              status: "error",
              error: msg,
              durationMs: Date.now() - startedAt,
            });
            break;
          }
        }
      } finally {
        setIsPipelineRunning(false);
        abortRef.current = null;
      }
    },
    [
      validateInputs,
      isPipelineRunning,
      torText,
      companyProfile,
      targetMarginPercent,
      budgetCeiling,
      parserOutput,
      estimatorOutput,
      proposalOutput,
      auditorOutput,
      setAgentStatus,
      callAgentEndpoint,
    ]
  );

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleLoadSample = (sample: TenderSample) => {
    setTorText(sample.torText);
    setCompanyProfile(sample.companyProfile);
    setTargetMarginPercent(sample.targetMarginPercent);
    setBudgetCeiling(sample.budgetCeiling);
    setActiveSampleId(sample.id);
    setValidationError(null);
  };

  const handleReset = () => {
    setTorText("");
    setCompanyProfile("");
    setTargetMarginPercent(20);
    setBudgetCeiling("");
    setActiveSampleId(null);
    setParserOutput(null);
    setEstimatorOutput(null);
    setProposalOutput(null);
    setAuditorOutput(null);
    setCheckedRequirementIds([]);
    setAgentStates(INITIAL_AGENT_STATES);
    setValidationError(null);
    setActiveTab("parser");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleToggleCheck = (id: string) => {
    setCheckedRequirementIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyProposal = async () => {
    const content =
      proposalOutput?.markdown ||
      buildFullPackageMarkdown({
        parser: parserOutput,
        estimator: estimatorOutput,
        proposal: proposalOutput,
        auditor: auditorOutput,
      });
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedProposal(true);
      setTimeout(() => setCopiedProposal(false), 2000);
    } catch {
      // Fallback copy method
      const ta = document.createElement("textarea");
      ta.value = content;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedProposal(true);
      setTimeout(() => setCopiedProposal(false), 2000);
    }
  };

  const handleDownloadPackage = (ext: "md" | "txt") => {
    const content = buildFullPackageMarkdown({
      parser: parserOutput,
      estimator: estimatorOutput,
      proposal: proposalOutput,
      auditor: auditorOutput,
    });
    const slug = sanitizeSlug(parserOutput?.projectTitle);
    const mime =
      ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
    downloadTextFile(`${slug}-paket-proposal-rab.${ext}`, content, mime);
  };

  const hasAnyOutput = Boolean(
    parserOutput || estimatorOutput || proposalOutput || auditorOutput
  );

  const hasOutputMap: Record<AgentKey, boolean> = {
    parser: Boolean(parserOutput),
    estimator: Boolean(estimatorOutput),
    proposal: Boolean(proposalOutput),
    auditor: Boolean(auditorOutput),
  };

  const navTabJump = (tab: AgentKey) => {
    setActiveTab(tab);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#studio"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BidMaster
          </a>

          <nav
            aria-label="Navigasi Agen"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navTabJump("parser")}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === "parser"
                  ? "text-[#0F3D5E] border-[#0F3D5E]"
                  : "border-transparent"
              }`}
            >
              Parser Syarat
            </button>
            <button
              type="button"
              onClick={() => navTabJump("estimator")}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === "estimator"
                  ? "text-[#0F3D5E] border-[#0F3D5E]"
                  : "border-transparent"
              }`}
            >
              Estimasi RAB
            </button>
            <button
              type="button"
              onClick={() => navTabJump("proposal")}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === "proposal"
                  ? "text-[#0F3D5E] border-[#0F3D5E]"
                  : "border-transparent"
              }`}
            >
              Draf Proposal
            </button>
            <button
              type="button"
              onClick={() => navTabJump("auditor")}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === "auditor"
                  ? "text-[#0F3D5E] border-[#0F3D5E]"
                  : "border-transparent"
              }`}
            >
              Audit Kepatuhan
            </button>
          </nav>

          <button
            type="button"
            onClick={() => handleRunFrom("parser")}
            disabled={isPipelineRunning}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0A2D47] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPipelineRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Memproses...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Jalankan 4 Agen
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Studio Content */}
      <main id="studio" className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Intro Strip */}
        <section className="mb-6 lg:mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Multi-Agent Tender & Proposal Studio
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600">
              Bedah dokumen permintaan penawaran (RFP/TOR), hitung struktur biaya & WBS, susun draf proposal teknis dalam Bahasa Indonesia, lalu audit kesiapan kepatuhan dalam satu alur kerja terpadu.
            </p>
          </div>

          {hasAnyOutput && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyProposal}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedProposal ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Salin Proposal
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPackage("md")}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Unduh Paket (.md)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPackage("txt")}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Unduh (.txt)
              </button>
            </div>
          )}
        </section>

        {/* Two-Column Studio Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Input Panel */}
          <div className="xl:col-span-4 xl:sticky xl:top-24">
            <InputPanel
              torText={torText}
              onChangeTor={(val) => {
                setTorText(val);
                setActiveSampleId(null);
              }}
              companyProfile={companyProfile}
              onChangeProfile={(val) => {
                setCompanyProfile(val);
                setActiveSampleId(null);
              }}
              targetMarginPercent={targetMarginPercent}
              onChangeMargin={setTargetMarginPercent}
              budgetCeiling={budgetCeiling}
              onChangeBudgetCeiling={setBudgetCeiling}
              activeSampleId={activeSampleId}
              onLoadSample={handleLoadSample}
              onRunAll={() => handleRunFrom("parser")}
              onStop={handleStop}
              onReset={handleReset}
              isRunning={isPipelineRunning}
              validationError={validationError}
            />
          </div>

          {/* Right Inspection Workspace */}
          <section
            ref={workspaceRef}
            className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden min-h-[600px] flex flex-col"
          >
            <AgentStepper
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              agentStates={agentStates}
              hasOutput={hasOutputMap}
            />

            <div className="flex-1">
              {agentStates[activeTab].status === "running" ? (
                <RunningStateView agent={activeTab} elapsedSec={elapsedSec} />
              ) : agentStates[activeTab].status === "error" ? (
                <ErrorStateView
                  agent={activeTab}
                  message={agentStates[activeTab].error || "Gagal memproses."}
                  onRetry={() => handleRunFrom(activeTab)}
                />
              ) : activeTab === "parser" && parserOutput ? (
                <ParserView
                  data={parserOutput}
                  checkedIds={checkedRequirementIds}
                  onToggleCheck={handleToggleCheck}
                  onRerun={() => handleRunFrom("parser")}
                  isBusy={isPipelineRunning}
                />
              ) : activeTab === "estimator" && estimatorOutput ? (
                <EstimatorView
                  data={estimatorOutput}
                  budgetCeiling={budgetCeiling}
                  onRerun={() => handleRunFrom("estimator")}
                  isBusy={isPipelineRunning}
                />
              ) : activeTab === "proposal" && proposalOutput ? (
                <ProposalView
                  data={proposalOutput}
                  onCopyProposal={handleCopyProposal}
                  copiedProposal={copiedProposal}
                  onDownloadMarkdown={() => handleDownloadPackage("md")}
                  onDownloadTxt={() => handleDownloadPackage("txt")}
                  onRerun={() => handleRunFrom("proposal")}
                  isBusy={isPipelineRunning}
                />
              ) : activeTab === "auditor" && auditorOutput ? (
                <AuditorView
                  data={auditorOutput}
                  onRerun={() => handleRunFrom("auditor")}
                  isBusy={isPipelineRunning}
                />
              ) : (
                <EmptyStateView
                  activeTab={activeTab}
                  hasParser={Boolean(parserOutput)}
                  onRunAll={() => handleRunFrom("parser")}
                  isBusy={isPipelineRunning}
                />
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Minimal Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>BidMaster Multi-Agent Tender & Proposal Studio</span>
          <span>Draf kerja tersimpan otomatis di peramban ini.</span>
        </div>
      </footer>
    </div>
  );
}

function RunningStateView({
  agent,
  elapsedSec,
}: {
  agent: AgentKey;
  elapsedSec: number;
}) {
  const info = AGENT_DESCRIPTIONS[agent];
  return (
    <div className="p-8 lg:p-12 space-y-6">
      <div className="flex items-start gap-4 max-w-xl">
        <Loader2
          className="w-6 h-6 text-[#0F3D5E] animate-spin shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-slate-900">{info.title}</h2>
          <p className="text-sm leading-relaxed text-slate-600">{info.detail}</p>
          <p className="font-mono text-xs text-slate-500 tabular-nums pt-1">
            Waktu berjalan: {elapsedSec} detik
          </p>
        </div>
      </div>

      {/* Geometry-matched clean skeletons */}
      <div className="space-y-4 pt-4 border-t border-slate-100">
        <div className="grid grid-cols-3 gap-4">
          <div className="h-16 rounded-md bg-slate-100 animate-pulse" />
          <div className="h-16 rounded-md bg-slate-100 animate-pulse" />
          <div className="h-16 rounded-md bg-slate-100 animate-pulse" />
        </div>
        <div className="h-4 w-2/3 rounded bg-slate-100 animate-pulse" />
        <div className="h-28 rounded-md bg-slate-100 animate-pulse" />
        <div className="h-28 rounded-md bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
}

function ErrorStateView({
  agent,
  message,
  onRetry,
}: {
  agent: AgentKey;
  message: string;
  onRetry: () => void;
}) {
  const labels: Record<AgentKey, string> = {
    parser: "Agen 1 (Pembedah Syarat)",
    estimator: "Agen 2 (Estimasi & RAB)",
    proposal: "Agen 3 (Draf Proposal)",
    auditor: "Agen 4 (Audit Kepatuhan)",
  };
  return (
    <div className="p-8 lg:p-12 flex flex-col items-start gap-4 max-w-xl">
      <div className="flex items-center gap-2.5 text-red-700">
        <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Proses {labels[agent]} Gagal</h2>
      </div>
      <p className="text-sm leading-relaxed text-slate-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-md bg-[#0F3D5E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2D47] transition-colors cursor-pointer"
      >
        <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
        Coba Ulangi Tahap Ini
      </button>
    </div>
  );
}

function EmptyStateView({
  activeTab,
  hasParser,
  onRunAll,
  isBusy,
}: {
  activeTab: AgentKey;
  hasParser: boolean;
  onRunAll: () => void;
  isBusy: boolean;
}) {
  const stages = [
    {
      num: "01",
      title: "Pembedah Syarat Tender (RFP & TOR Parser)",
      desc: "Mengekstrak ruang lingkup pekerjaan, tenggat kritis, kualifikasi teknis, dokumen legal wajib, serta pertanyaan klarifikasi aanwijzing.",
    },
    {
      num: "02",
      title: "Perancang Sumber Daya & Estimasi Biaya (RAB)",
      desc: "Menyusun komposisi tenaga ahli, komponen infrastruktur, timeline Work Breakdown Structure (WBS), kontinjensi, margin sehat, dan PPN 11%.",
    },
    {
      num: "03",
      title: "Penulis Proposal Solusi Teknis",
      desc: "Menghasilkan draf proposal B2B lengkap dalam Bahasa Indonesia format Markdown yang siap disalin atau diunduh.",
    },
    {
      num: "04",
      title: "Auditor Kepatuhan & Peluang Menang",
      desc: "Memeriksa silang draf proposal dan RAB terhadap seluruh syarat Agen 1, memetakan risiko proyek, dan merekomendasikan strategi menang.",
    },
  ];

  const isWaitingPrevious = activeTab !== "parser" && !hasParser;

  return (
    <div className="p-6 lg:p-10 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          {isWaitingPrevious
            ? "Tahap ini menunggu hasil agen sebelumnya"
            : "Alur Kerja 4 Agen Spesialis Siap Dijalankan"}
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Contoh dokumen tender sudah terisi di panel kiri. Klik{" "}
          <span className="font-semibold text-slate-900">Jalankan 4 Agen</span>{" "}
          untuk membedah dokumen TOR, menghitung estimasi RAB, menulis proposal, dan melakukan audit kepatuhan secara otomatis berurutan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stages.map((stage) => (
          <div
            key={stage.num}
            className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-1.5"
          >
            <span className="font-mono text-xs font-medium text-[#0F3D5E] tabular-nums">
              Agen {stage.num}
            </span>
            <h3 className="text-sm font-semibold text-slate-900">{stage.title}</h3>
            <p className="text-xs leading-relaxed text-slate-600">{stage.desc}</p>
          </div>
        ))}
      </div>

      <div>
        <button
          type="button"
          onClick={onRunAll}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-md bg-[#0F3D5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2D47] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          Mulai Analisis 4 Agen
        </button>
      </div>
    </div>
  );
}
