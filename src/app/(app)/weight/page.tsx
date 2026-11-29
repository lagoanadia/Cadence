import { ArrowDown, ArrowUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { listWeights } from "@/features/weight/queries";
import { chartPath, chartPoints, formatChange, formatKg, inRange, type Range, RANGES, withDeltas } from "@/features/weight/weight";
import { WeightForm } from "@/features/weight/weight-form";
import { formatDay } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Weight" };

const W = 300;
const H = 120;

// Just the weight: the number, its line, and the history. No body fat, no BMI.
export default async function WeightPage({ searchParams }: PageProps<"/weight">) {
  const userId = await requireUserId();
  const [entries, today, settings] = await Promise.all([listWeights(userId), userToday(userId), getUserSettings(userId)]);
  const { range: param } = await searchParams;
  const range: Range = RANGES.find((r) => r === param) ?? "3m";

  const shown = inRange(entries, range, today);
  const latest = entries.at(-1) ?? null;
  const first = shown[0] ?? null;
  const points = chartPoints(shown.map((e) => e.kgTenths), W, H);
  const path = chartPath(shown.map((e) => e.kgTenths), W, H);
  const history = withDeltas(entries);
  // Three date labels under the chart: first, middle, last
  const labels = shown.length > 2 ? [shown[0], shown[Math.floor(shown.length / 2)], shown[shown.length - 1]] : shown;

  return (
    <Screen>
      <PageHeader eyebrow={entries[0] ? `since ${formatDay(entries[0].date, { day: "numeric", month: "short" })}` : "start today"} title="weight.">
        <Link href="/settings#goals" className="border-2 border-ink bg-card px-3 py-1.5 font-mono text-[12px] tracking-[0.06em] uppercase">
          {settings.weightGoalTenths ? `goal ${formatKg(settings.weightGoalTenths)} kg` : "set goal"}
        </Link>
      </PageHeader>

      <Paper corner="terracotta" tape="top" className="mt-6 px-5 pt-6 pb-4">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="title text-[56px] tabular">{latest ? formatKg(latest.kgTenths) : "—"}</span>
          <span className="text-[20px] font-semibold text-ink-soft">kg</span>
          {latest && first && shown.length > 1 && (
            <span className="hand ml-auto text-[22px]">
              {formatChange(latest.kgTenths - first.kgTenths)} since {formatDay(first.date, { month: "short" }).toLowerCase()}!
            </span>
          )}
        </div>

        {shown.length > 1 ? (
          <div className="relative mt-4">
            <svg viewBox={`-8 -8 ${W + 16} ${H + 16}`} className="w-full overflow-visible" role="img" aria-label={`Weight, ${shown.length} weigh-ins`}>
              {[H / 3, (2 * H) / 3].map((y) => (
                <line key={y} x1="0" x2={W} y1={y} y2={y} stroke="var(--line)" strokeDasharray="4 5" />
              ))}
              <path d={path} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
              {points.slice(0, -1).map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x - 4.5} y={y - 4.5} width="9" height="9" fill="#fff" stroke="var(--ink)" strokeWidth="2" />
              ))}
              {points.length > 0 && <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="7" fill="var(--terracotta)" />}
            </svg>
            <span className="hand absolute right-10 bottom-6 text-[20px]">you are here ↗</span>
            <div className="mt-2 flex justify-between font-mono text-[11px] text-ink-soft uppercase">
              {labels.map((e) => (
                <span key={e.date}>{formatDay(e.date, { day: "numeric", month: "short" })}</span>
              ))}
            </div>
          </div>
        ) : (
          <p className="hand mt-3 text-[22px]">weigh in on a few days to see your line</p>
        )}
      </Paper>

      <div className="mt-4">
        <SegmentedLinks
          items={RANGES.map((r) => ({ href: r === "3m" ? "/weight" : `/weight?range=${r}`, label: r === "all" ? "all" : r.toUpperCase(), active: r === range }))}
        />
      </div>

      <div className="mt-4">
        <WeightForm last={latest?.kgTenths ?? null} />
      </div>

      <div className="mt-6 flex items-baseline justify-between">
        <h2 className="title text-[24px]">history</h2>
        <span className="font-mono text-[13px] text-ink-soft">{entries.length} logs</span>
      </div>
      <Paper className="mt-3 px-5 py-1">
        <ul>
          {history.map((entry) => (
            <li key={entry.date} className="flex items-center gap-3 border-b border-dashed border-line py-3.5 last:border-0">
              <span className="flex-1 font-mono text-[13px] text-ink-soft uppercase">
                {formatDay(entry.date, { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}
              </span>
              <span className="text-[16px] font-semibold tabular">{formatKg(entry.kgTenths)} kg</span>
              {entry.delta !== null && entry.delta !== 0 ? (
                <span
                  className={`flex w-[68px] items-center justify-center gap-1 rounded-full border-2 py-0.5 font-mono text-[12px] ${entry.delta < 0 ? "border-check text-check" : "border-terracotta text-terracotta"}`}
                >
                  {entry.delta < 0 ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />}
                  {formatKg(Math.abs(entry.delta))}
                </span>
              ) : (
                <span className="w-[68px]" />
              )}
            </li>
          ))}
          {history.length === 0 && <li className="hand py-3 text-[22px]">no weigh-ins yet</li>}
        </ul>
      </Paper>
    </Screen>
  );
}
