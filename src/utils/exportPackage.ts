import type {
  AuditorOutput,
  EstimatorOutput,
  ParserOutput,
  ProposalOutput,
} from "../types/tender";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatIDR(value: number): string {
  if (!Number.isFinite(value)) return "Rp 0";
  return idrFormatter.format(Math.round(value));
}

export function formatCompactIDR(value: number): string {
  if (!Number.isFinite(value)) return "Rp 0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    })} jt`;
  }
  return formatIDR(value);
}

const CATEGORY_LABEL: Record<string, string> = {
  scope_of_work: "Lingkup Kerja",
  timeline: "Jadwal & Tenggat",
  technical_qualification: "Kualifikasi Teknis",
  administrative_doc: "Dokumen Admin",
  evaluation_criteria: "Kriteria Evaluasi",
};

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABEL[category] || category;
}

export function parseBudgetCeiling(text: string): number | null {
  if (!text) return null;
  const lower = text.toLowerCase().trim();
  const numericMatch = lower.replace(/\./g, "").replace(",", ".").match(/[\d.]+/);
  if (!numericMatch) return null;
  const num = parseFloat(numericMatch[0]);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (lower.includes("miliar") || lower.includes("milyar") || /\b\d+(?:[.,]\d+)?\s*m\b/.test(lower)) {
    return num < 1000 ? num * 1_000_000_000 : num;
  }
  if (lower.includes("juta") || /\bjt\b/.test(lower)) {
    return num < 1_000_000 ? num * 1_000_000 : num;
  }
  return num;
}

export function buildFullPackageMarkdown(params: {
  parser: ParserOutput | null;
  estimator: EstimatorOutput | null;
  proposal: ProposalOutput | null;
  auditor: AuditorOutput | null;
}): string {
  const { parser, estimator, proposal, auditor } = params;
  const sections: string[] = [];
  const today = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  sections.push(`# Paket Lengkap Proposal & RAB Tender — BidMaster Studio`);
  sections.push(`Tanggal Ekspor: ${today}`);
  if (parser) {
    sections.push(`**Proyek:** ${parser.projectTitle}  `);
    sections.push(`**Klien:** ${parser.clientName}  `);
    sections.push(`**Durasi:** ${parser.estimatedDurationText}`);
  }
  sections.push("---");

  if (proposal?.markdown) {
    sections.push(proposal.markdown.trim());
    sections.push("\n---\n");
  }

  if (estimator) {
    sections.push("## Lampiran A: Rincian Rencana Anggaran Biaya (RAB) & Jadwal WBS");
    sections.push(estimator.summary);

    sections.push("\n### A.1 Kebutuhan Tim & Tenaga Ahli");
    sections.push("| Peran | Qty | Durasi (Bln) | Tarif / Bulan | Subtotal | Keterangan |");
    sections.push("| --- | ---: | ---: | ---: | ---: | --- |");
    for (const r of estimator.teamRoles) {
      sections.push(
        `| ${r.role} | ${r.qty} | ${r.durationMonths} | ${formatIDR(r.ratePerMonth)} | ${formatIDR(r.subtotal)} | ${r.justification} |`
      );
    }

    sections.push("\n### A.2 Komponen Infrastruktur, Lisensi & Material");
    sections.push("| Komponen | Kategori | Qty | Satuan | Harga Satuan | Subtotal | Catatan |");
    sections.push("| --- | --- | ---: | --- | ---: | ---: | --- |");
    for (const i of estimator.infrastructureItems) {
      sections.push(
        `| ${i.item} | ${i.category} | ${i.qty} | ${i.unit} | ${formatIDR(i.unitCost)} | ${formatIDR(i.subtotal)} | ${i.notes} |`
      );
    }

    const f = estimator.financialSummary;
    sections.push("\n### A.3 Ringkasan Struktur Biaya");
    sections.push("| Komponen Keuangan | Nilai (IDR) |");
    sections.push("| --- | ---: |");
    sections.push(`| Total Biaya Tenaga Ahli | ${formatIDR(f.laborCost)} |`);
    sections.push(`| Total Infrastruktur & Material | ${formatIDR(f.infraCost)} |`);
    sections.push(`| **Total Biaya Langsung** | **${formatIDR(f.directCost)}** |`);
    sections.push(`| Kontinjensi Risiko (${f.contingencyPercent}%) | ${formatIDR(f.contingencyAmount)} |`);
    sections.push(`| Subtotal Sebelum Margin | ${formatIDR(f.subtotalBeforeMargin)} |`);
    sections.push(`| Margin Sehat (${f.marginPercent}%) | ${formatIDR(f.marginAmount)} |`);
    sections.push(`| Total Sebelum PPN | ${formatIDR(f.totalBeforeTax)} |`);
    sections.push(`| PPN (${f.taxPercent}%) | ${formatIDR(f.taxAmount)} |`);
    sections.push(`| **TOTAL PENAWARAN (Termasuk PPN)** | **${formatIDR(f.grandTotal)}** |`);

    sections.push("\n### A.4 Work Breakdown Structure (WBS)");
    sections.push("| Kode | Fase Pekerjaan | Minggu | Mandays | Milestone Utama | Deliverable |");
    sections.push("| --- | --- | :---: | ---: | --- | --- |");
    for (const w of estimator.wbsPhases) {
      sections.push(
        `| ${w.phaseCode} | ${w.phaseName} | M${w.weekStart}–M${w.weekEnd} | ${w.effortManDays} | ${w.keyMilestone} | ${w.deliverables.join("; ")} |`
      );
    }
    sections.push("\n---\n");
  }

  if (parser) {
    sections.push("## Lampiran B: Checklist Persyaratan Hasil Pembedahan TOR");
    sections.push("| ID | Kategori | Persyaratan | Prioritas | Ringkasan |");
    sections.push("| --- | --- | --- | :---: | --- |");
    for (const req of parser.requirements) {
      sections.push(
        `| ${req.id} | ${getCategoryLabel(req.category)} | ${req.title} | ${req.priority === "wajib" ? "Wajib" : "Nilai Tambah"} | ${req.description} |`
      );
    }
    sections.push("\n---\n");
  }

  if (auditor) {
    sections.push("## Lampiran C: Ringkasan Audit Kepatuhan & Peluang Menang");
    sections.push(`**Estimasi Kesiapan Menang:** ${auditor.winRatePercentage}%  `);
    sections.push(`**Keputusan Auditor:** ${auditor.executiveVerdict}\n`);
    sections.push(`**Audit Anggaran:** ${auditor.budgetAuditNotes}\n`);

    sections.push("### C.1 Saran Peningkatan Daya Saing");
    for (const s of auditor.competitivenessSuggestions) {
      sections.push(`- **[${s.priority.toUpperCase()}] ${s.title}**: ${s.recommendation} *(Dampak: ${s.expectedImpact})*`);
    }

    sections.push("\n### C.2 Risiko Belum Dimitigasi");
    for (const r of auditor.unmitigatedRisks) {
      sections.push(`- **[${r.severity.toUpperCase()}] ${r.risk}**: ${r.impact}. *Mitigasi:* ${r.mitigation}`);
    }
  }

  return sections.join("\n");
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeSlug(title: string | undefined): string {
  if (!title) return "paket-proposal-tender";
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "paket-proposal-tender";
}
