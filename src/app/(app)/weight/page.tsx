import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
import { listWeights } from "@/features/weight/queries";
import { changeSinceStart, chartPath, formatChange, formatKg } from "@/features/weight/weight";
import { WeightForm } from "@/features/weight/weight-form";
import { formatDay } from "@/lib/dates";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Weight" };

const CHART_W = 300;
const CHART_H = 120;

// Just the weight. No body fat, no BMI: one number and how it's moving.
export default async function WeightPage() {
  const userId = await requireUserId();
  const entries = await listWeights(userId);
  const latest = entries.at(-1) ?? null;
  const recent = entries.slice(-30);
  const path = chartPath(recent.map((e) => e.kgTenths), CHART_W, CHART_H);
  const change = changeSinceStart(entries);

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <h1 className="text-[17px] font-semibold">Weight</h1>
        {entries.length > 1 && <span className="text-[15px] text-ink-soft tabular">{formatChange(change)} since start</span>}
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <div className="text-center">
          <p className="hero-number text-[76px]">{latest ? formatKg(latest.kgTenths) : "—"}</p>
          <p className="mt-3 text-[15px] font-medium text-ink-soft">
            kg{latest && <span className="text-ink-soft"> · {formatDay(latest.date, { day: "numeric", month: "short" })}</span>}
          </p>
        </div>

        {recent.length > 1 ? (
          <svg viewBox={`-6 -6 ${CHART_W + 12} ${CHART_H + 12}`} className="mt-8 w-full overflow-visible" role="img" aria-label={`Weight over the last ${recent.length} weigh-ins`}>
            <defs>
              <linearGradient id="weight-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#5fbf4a" stopOpacity="0.35" />
                <stop offset="1" stopColor="#5fbf4a" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${path} L${CHART_W} ${CHART_H} L0 ${CHART_H} Z`} fill="url(#weight-fill)" />
            <path d={path} fill="none" stroke="#5fbf4a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <p className="mt-8 text-center text-[15px] text-ink-soft">Weigh in on a few days to see your line.</p>
        )}
      </div>

      <WeightForm last={latest?.kgTenths ?? null} />
    </Screen>
  );
}
