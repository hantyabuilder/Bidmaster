import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Calculator,
  FileText,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { AgentKey, AgentRunState } from "../types/tender";

interface AgentStepperProps {
  activeTab: AgentKey;
  onSelectTab: (tab: AgentKey) => void;
  agentStates: Record<AgentKey, AgentRunState>;
  hasOutput: Record<AgentKey, boolean>;
}

const AGENT_META: Array<{
  key: AgentKey;
  step: string;
  label: string;
  role: string;
  icon: typeof ClipboardList;
}> = [
  {
    key: "parser",
    step: "01",
    label: "Pembedah Syarat",
    role: "RFP & TOR Parser",
    icon: ClipboardList,
  },
  {
    key: "estimator",
    step: "02",
    label: "Estimasi & RAB",
    role: "Effort & Cost",
    icon: Calculator,
  },
  {
    key: "proposal",
    step: "03",
    label: "Draf Proposal",
    role: "Technical Writer",
    icon: FileText,
  },
  {
    key: "auditor",
    step: "04",
    label: "Audit & Peluang",
    role: "Compliance Auditor",
    icon: ShieldCheck,
  },
];

function formatDuration(ms: number | null): string {
  if (ms === null || ms <= 0) return "";
  return `${(ms / 1000).toFixed(1)} dtk`;
}

export function AgentStepper({
  activeTab,
  onSelectTab,
  agentStates,
  hasOutput,
}: AgentStepperProps) {
  return (
    <div
      role="tablist"
      aria-label="Tahapan 4 Agen AI"
      className="grid grid-cols-2 lg:grid-cols-4 border-b border-slate-200 bg-white"
    >
      {AGENT_META.map((agent, idx) => {
        const state = agentStates[agent.key];
        const isActive = activeTab === agent.key;
        const done = hasOutput[agent.key] && state.status !== "running";
        const Icon = agent.icon;

        let statusText = "Menunggu";
        let statusColor = "text-slate-500";
        let StatusIcon = Icon;

        if (state.status === "running") {
          statusText = "Memproses...";
          statusColor = "text-[#0F3D5E]";
          StatusIcon = Loader2;
        } else if (state.status === "error") {
          statusText = "Gagal";
          statusColor = "text-red-700";
          StatusIcon = AlertCircle;
        } else if (done) {
          statusText = state.durationMs ? `Selesai · ${formatDuration(state.durationMs)}` : "Selesai";
          statusColor = "text-emerald-700";
          StatusIcon = CheckCircle2;
        }

        return (
          <button
            key={agent.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onSelectTab(agent.key)}
            className={`group relative flex flex-col gap-1 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F3D5E] cursor-pointer ${
              idx !== 0 ? "lg:border-l border-slate-200" : ""
            } ${
              idx % 2 === 1 ? "border-l border-slate-200" : ""
            } ${idx >= 2 ? "border-t lg:border-t-0 border-slate-200" : ""} ${
              isActive
                ? "bg-slate-50/90"
                : "bg-white hover:bg-slate-50/60"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-medium text-slate-500 tabular-nums">
                {agent.step}. {agent.role}
              </span>
              <StatusIcon
                className={`w-4 h-4 shrink-0 ${statusColor} ${
                  state.status === "running" ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
            </div>
            <span
              className={`font-display text-sm font-semibold whitespace-nowrap truncate ${
                isActive ? "text-[#0F3D5E]" : "text-slate-900"
              }`}
            >
              {agent.label}
            </span>
            <span className={`text-xs font-medium whitespace-nowrap truncate ${statusColor}`}>
              {statusText}
            </span>
            {isActive && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[#0F3D5E]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
