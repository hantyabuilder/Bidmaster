import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  RotateCw,
  ShieldAlert,
} from "lucide-react";
import type {
  AuditorOutput,
  ComplianceCheckItem,
  ComplianceStatus,
  SeverityLevel,
} from "../types/tender";

interface AuditorViewProps {
  data: AuditorOutput;
  onRerun?: () => void;
  isBusy: boolean;
}

const READINESS_META: Record<
  AuditorOutput["readinessTier"],
  { label: string; colorClass: string }
> = {
  siap_ajukan: { label: "Siap Diajukan", colorClass: "text-emerald-700" },
  perlu_revisi_minor: { label: "Perlu Revisi Minor", colorClass: "text-amber-700" },
  perlu_revisi_mayor: { label: "Perlu Revisi Mayor", colorClass: "text-red-700" },
};

function statusLabel(status: ComplianceStatus): { text: string; className: string; Icon: typeof CheckCircle2 } {
  if (status === "terpenuhi") {
    return { text: "Terpenuhi", className: "text-emerald-700", Icon: CheckCircle2 };
  }
  if (status === "sebagian") {
    return { text: "Sebagian", className: "text-amber-700", Icon: AlertTriangle };
  }
  return { text: "Belum", className: "text-red-700", Icon: AlertCircle };
}

function severityLabel(sev: SeverityLevel): { text: string; className: string } {
  if (sev === "tinggi") return { text: "Tinggi", className: "text-red-700" };
  if (sev === "sedang") return { text: "Sedang", className: "text-amber-700" };
  return { text: "Rendah", className: "text-slate-600" };
}

export function AuditorView({ data, onRerun, isBusy }: AuditorViewProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | ComplianceStatus>("all");

  const filterList = (items: ComplianceCheckItem[]) =>
    statusFilter === "all" ? items : items.filter((item) => item.status === statusFilter);

  const allChecks = [...data.adminComplianceChecklist, ...data.technicalComplianceChecklist];
  const passCount = allChecks.filter((c) => c.status === "terpenuhi").length;
  const partialCount = allChecks.filter((c) => c.status === "sebagian").length;
  const failCount = allChecks.filter((c) => c.status === "belum").length;
  const readiness = READINESS_META[data.readinessTier] || READINESS_META.perlu_revisi_minor;

  const barColor =
    data.winRatePercentage >= 75
      ? "bg-emerald-600"
      : data.winRatePercentage >= 55
      ? "bg-amber-500"
      : "bg-red-600";

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Executive Verdict & Readiness Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-slate-200 items-start">
        <div className="lg:col-span-8 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-slate-500">
            <span className={readiness.colorClass}>{readiness.label}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{allChecks.length} item diaudit</span>
          </div>
          <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900">
            Audit Kepatuhan & Evaluasi Peluang Menang
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">{data.executiveVerdict}</p>
          <p className="text-xs leading-relaxed text-slate-500">{data.coverageSummary}</p>
        </div>

        <div className="lg:col-span-4 space-y-3 border border-slate-200 rounded-lg p-4 bg-slate-50/70">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Estimasi Kesiapan Menang</span>
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {data.winRatePercentage}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded bg-slate-200 overflow-hidden">
            <div
              className={`h-full rounded transition-all duration-300 ${barColor}`}
              style={{ width: `${data.winRatePercentage}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
            <div>
              <span className="block text-slate-500">Terpenuhi</span>
              <span className="font-mono font-semibold text-emerald-700">{passCount}</span>
            </div>
            <div>
              <span className="block text-slate-500">Sebagian</span>
              <span className="font-mono font-semibold text-amber-700">{partialCount}</span>
            </div>
            <div>
              <span className="block text-slate-500">Belum</span>
              <span className="font-mono font-semibold text-red-700">{failCount}</span>
            </div>
          </div>
          {onRerun && (
            <button
              type="button"
              onClick={onRerun}
              disabled={isBusy}
              className="w-full inline-flex items-center justify-center gap-2 mt-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              Ulangi Audit
            </button>
          )}
        </div>
      </div>

      {/* Budget Audit Callout */}
      <section className="space-y-1.5">
        <h3 className="text-sm font-semibold text-slate-900">Catatan Audit Komersial & RAB</h3>
        <p className="text-sm leading-relaxed text-slate-600">{data.budgetAuditNotes}</p>
      </section>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <h3 className="text-base font-semibold text-slate-900">
          Checklist Kelulusan Administrasi & Teknis
        </h3>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          {(
            [
              { key: "all", label: `Semua (${allChecks.length})` },
              { key: "terpenuhi", label: `Terpenuhi (${passCount})` },
              { key: "sebagian", label: `Sebagian (${partialCount})` },
              { key: "belum", label: `Belum (${failCount})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === opt.key
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Compliance Table */}
      <section className="space-y-2.5">
        <h4 className="text-sm font-semibold text-slate-800">
          1. Kelulusan Administrasi & Legalitas
        </h4>
        <ComplianceTable items={filterList(data.adminComplianceChecklist)} />
      </section>

      {/* Technical Compliance Table */}
      <section className="space-y-2.5">
        <h4 className="text-sm font-semibold text-slate-800">
          2. Kelulusan Teknis & Ruang Lingkup
        </h4>
        <ComplianceTable items={filterList(data.technicalComplianceChecklist)} />
      </section>

      {/* Risks & Competitiveness Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2">
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-700" aria-hidden="true" />
            Risiko Belum Dimitigasi
          </h3>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
            {data.unmitigatedRisks.map((risk, idx) => {
              const sev = severityLabel(risk.severity);
              return (
                <div key={idx} className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{risk.risk}</p>
                    <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${sev.className}`}>
                      Risiko {sev.text}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    <span className="font-medium text-slate-700">Dampak:</span> {risk.impact}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    <span className="font-medium text-[#0F3D5E]">Mitigasi:</span> {risk.mitigation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-[#0F3D5E]" aria-hidden="true" />
            Saran Peningkatan Daya Saing
          </h3>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
            {data.competitivenessSuggestions.map((s, idx) => {
              const prio = severityLabel(s.priority);
              return (
                <div key={idx} className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                    <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${prio.className}`}>
                      Prioritas {prio.text}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{s.recommendation}</p>
                  <p className="text-xs leading-relaxed text-emerald-800">
                    <span className="font-medium">Dampak yang diharapkan:</span> {s.expectedImpact}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function ComplianceTable({ items }: { items: ComplianceCheckItem[] }) {
  if (items.length === 0) {
    return (
      <div className="border border-slate-200 rounded-lg p-5 text-center text-xs text-slate-500 bg-white">
        Tidak ada item sesuai filter status yang dipilih.
      </div>
    );
  }
  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-2.5 px-3 w-20 whitespace-nowrap">Kode</th>
              <th className="py-2.5 px-3">Persyaratan & Bukti Draf</th>
              <th className="py-2.5 px-3 w-28 whitespace-nowrap">Status</th>
              <th className="py-2.5 px-3 w-64">Tindak Lanjut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.map((item, idx) => {
              const st = statusLabel(item.status);
              const Icon = st.Icon;
              return (
                <tr key={`${item.reqId}-${idx}`} className="hover:bg-slate-50">
                  <td className="py-3 px-3 align-top font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {item.reqId}
                  </td>
                  <td className="py-3 px-3 align-top">
                    <p className="font-medium text-slate-900 text-sm">{item.requirement}</p>
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                      {item.evidence}
                    </p>
                  </td>
                  <td className="py-3 px-3 align-top whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${st.className}`}>
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {st.text}
                    </span>
                  </td>
                  <td className="py-3 px-3 align-top text-xs leading-relaxed text-slate-700">
                    {item.actionNeeded}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
