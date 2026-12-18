import { useEffect, useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import type { NewLawEntry } from '../types';
import { loadNewLaws } from '../lib/dataLoader';

const BAR_LABELS: Record<string, string> = {
  BAR1: 'เนติฯ ขาแพ่ง',
  BAR2: 'เนติฯ ขาอาญา',
  BAR3: 'เนติฯ ขาวิธีพิจารณาความแพ่ง',
  BAR4: 'เนติฯ ขาวิธีพิจารณาความอาญา'
};

function formatThaiDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/** กฎหมายใหม่ พ.ศ. 2569 ที่คัดสรรและอ้างอิงแหล่งทางการ (สร้างตอน build ไม่ใช้เครือข่ายตอนใช้งาน) */
export function NewLaws() {
  const [laws, setLaws] = useState<NewLawEntry[]>([]);

  useEffect(() => {
    loadNewLaws()
      .then(setLaws)
      .catch(() => setLaws([]));
  }, []);

  if (laws.length === 0) return null;

  return (
    <section aria-labelledby="new-laws-2026-heading" className="space-y-3">
      <div>
        <h2
          id="new-laws-2026-heading"
          className="flex items-center gap-2 text-base font-bold tracking-tight text-ink"
        >
          <Sparkles className="h-5 w-5 text-accent" strokeWidth={1.75} />
          กฎหมายใหม่ พ.ศ. 2569
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
          พระราชบัญญัติที่ประกาศในปี พ.ศ. 2569 และยืนยันวันประกาศ/วันใช้บังคับจากราชกิจจานุเบกษาหรือหน่วยงานทางการแล้ว
        </p>
      </div>

      <div className="space-y-3">
        {laws.map((law) => (
          <article
            key={law.name}
            className="rounded-xl border border-hairline bg-surface p-4 space-y-2"
          >
            <h3 className="text-sm font-bold leading-snug text-ink">{law.name}</h3>
            <p className="tabular-nums text-[11px] leading-relaxed text-ink-muted">
              ประกาศ {formatThaiDate(law.promulgatedDate)} · มีผล {formatThaiDate(law.effectiveDate)}
            </p>
            <p className="text-xs leading-relaxed text-ink-secondary">{law.effectiveNote}</p>
            <p className="text-sm leading-relaxed text-ink">{law.summary}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {law.relatedCourses.map((code) => (
                <span
                  key={code}
                  className="rounded-md border border-hairline bg-paper px-2 py-0.5 text-[11px] font-semibold text-accent"
                >
                  {code}
                </span>
              ))}
              {law.barBranches.map((b) => (
                <span
                  key={b}
                  className="rounded-md border border-hairline bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
                >
                  {BAR_LABELS[b] ?? b}
                </span>
              ))}
              <a
                href={law.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex min-h-[32px] items-center gap-1 text-[11px] font-medium text-accent hover:underline"
              >
                ที่มา: {law.sourceName}
                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
