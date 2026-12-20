import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Code2, Copy, Download, Eye, RotateCw } from "lucide-react";
import type { ProposalOutput } from "../types/tender";

interface ProposalViewProps {
  data: ProposalOutput;
  onCopyProposal: () => void;
  copiedProposal: boolean;
  onDownloadMarkdown: () => void;
  onDownloadTxt: () => void;
  onRerun?: () => void;
  isBusy: boolean;
}

export function ProposalView({
  data,
  onCopyProposal,
  copiedProposal,
  onDownloadMarkdown,
  onDownloadTxt,
  onRerun,
  isBusy,
}: ProposalViewProps) {
  const [mode, setMode] = useState<"preview" | "source">("preview");

  return (
    <div className="space-y-6 p-6 lg:p-8">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Draf Proposal Solusi Teknis
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 tabular-nums">
            <span>{data.wordCount.toLocaleString("id-ID")} kata</span>
            <span aria-hidden="true">·</span>
            <span>Estimasi baca {data.readingTimeMinutes} menit</span>
            <span aria-hidden="true">·</span>
            <span>Format Markdown siap pakai</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === "preview"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              Pratinjau
            </button>
            <button
              type="button"
              onClick={() => setMode("source")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === "source"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              Markdown
            </button>
          </div>

          <button
            type="button"
            onClick={onCopyProposal}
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
            onClick={onDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0F3D5E] rounded-md hover:bg-[#0A2D47] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Unduh Paket .md
          </button>

          <button
            type="button"
            onClick={onDownloadTxt}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            .txt
          </button>

          {onRerun && (
            <button
              type="button"
              onClick={onRerun}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              Tulis Ulang
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {mode === "preview" ? (
        <article className="mx-auto max-w-4xl bg-white border border-slate-200 rounded-lg p-6 sm:p-10">
          <div className="proposal-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {data.markdown}
            </ReactMarkdown>
          </div>
        </article>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-950">
          <pre className="p-5 text-xs leading-relaxed font-mono text-slate-200 overflow-x-auto whitespace-pre-wrap break-words max-h-[720px] overflow-y-auto">
            {data.markdown}
          </pre>
        </div>
      )}
    </div>
  );
}
