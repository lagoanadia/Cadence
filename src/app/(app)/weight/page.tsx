import type { Metadata } from "next";
import { Paper, Star } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { listWeights } from "@/features/weight/queries";
import { changeSinceStart, chartPath, formatChange, formatKg } from "@/features/weight/weight";
import { WeightForm } from "@/features/weight/weight-form";
import { formatDay } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Weight" };

const CHART_W = 300;
const CHART_H = 110;

// Just the weight. No body fat, no BMI: one number and how it's moving.
export default async function WeightPage() {
  const userId = await requireUserId();
  const [entries, today] = await Promise.all([listWeights(userId), userToday(userId)]);
  const latest = entries.at(-1) ?? null;
  const recent = entries.slice(-30);
  const path = chartPath(recent.map((e) => e.kgTenths), CHART_W, CHART_H);
  const change = changeSinceStart(entries);

  return (
    <Screen>
      <PageHeader eyebrow={formatDay(today, { weekday: "short", day: "numeric", month: "short" }).replace(",", " ·")} title="weight." />

      <Paper corner="terracotta" tape="top" className="relative mt-6 px-5 pt-7 pb-5 text-center">
        <Star className="absolute top-3 right-4 size-9 rotate-12" />
        <p className="title text-[72px] tabular">{latest ? formatKg(latest.kgTenths) : "—"}</p>
        <p className="mt-1 font-mono text-[13px] text-ink-soft">
          kg{latest && ` · ${formatDay(latest.date, { day: "numeric", month: "short" })}`}
        </p>
        {entries.length > 1 && <p className="hand mt-3 text-[24px]">{formatChange(change)} since you started</p>}
      </Paper>

      <Paper corner="lunch" className="mt-4 px-5 py-5">
        <p className="label-mono">last {recent.length} weigh-ins</p>
        {recent.length > 1 ? (
          <svg viewBox={`-6 -6 ${CHART_W + 12} ${CHART_H + 12}`} className="mt-3 w-full overflow-visible" role="img" aria-label={`Weight over the last ${recent.length} weigh-ins`}>
            <path d={path} fill="none" stroke="var(--check)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <p className="hand mt-3 text-[22px]">weigh in on a few days to see your line</p>
        )}
      </Paper>

      <div className="mt-auto pt-6">
        <WeightForm last={latest?.kgTenths ?? null} />
      </div>
    </Screen>
  );
}
