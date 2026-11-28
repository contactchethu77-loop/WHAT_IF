import type { DataProvenance } from '../types/whatif';

const STYLES: Record<DataProvenance, { label: string; cls: string }> = {
  user_provided: {
    label: 'User-Provided',
    cls: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  verified_external: {
    label: 'Verified External',
    cls: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  industry_benchmark: {
    label: 'Industry Benchmark',
    cls: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  system_estimate: {
    label: 'System Estimate',
    cls: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  assumption_unavailable: {
    label: 'Unavailable / Assumption',
    cls: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

export function ProvenanceBadge({ provenance }: { provenance: DataProvenance }) {
  const st = STYLES[provenance] || STYLES.system_estimate;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${st.cls}`}>
      {st.label}
    </span>
  );
}
