import { Target } from "lucide-react";
import type { Metadata } from "next";
import { IconTile, Row, SegmentedLinks, Tag } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { listWeights } from "@/features/weight/queries";
import { chartPath, chartPoints, formatChange, formatKg, inRange, type Range, RANGES, withDeltas } from "@/features/weight/weight";
import { WeightForm } from "@/features/weight/weight-form";
import { formatDay } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Peso" };

const W = 320;
const H = 100;

// Just the weight: the number, its line, the last few weigh-ins. No body fat, no BMI.
export default async function WeightPage({ searchParams }: PageProps<"/weight">) {
  const userId = await requireUserId();
  const [entries, today, settings] = await Promise.all([listWeights(userId), userToday(userId), getUserSettings(userId)]);
  const { range: param } = await searchParams;
  const range: Range = RANGES.find((r) => r === param) ?? "3m";

  const shown = inRange(entries, range, today);
  const latest = entries.at(-1) ?? null;
  const first = shown[0] ?? null;
  const values = shown.map((e) => e.kgTenths);
  const points = chartPoints(values, W, H);
  const history = withDeltas(entries).slice(0, 4); // the last few, so the screen doesn't scroll
  const labels = shown.length > 2 ? [shown[0], shown[Math.floor(shown.length / 2)], shown[shown.length - 1]] : shown;

  return (
    <Screen title="Peso">
      <div className="card px-4 py-3.5">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[40px] font-bold tracking-tight tabular">{latest ? formatKg(latest.kgTenths) : "—"}</span>
          <span className="font-semibold text-soft">kg</span>
          {latest && first && shown.length > 1 && (
            <Tag color={latest.kgTenths <= first.kgTenths ? "green" : "red"} className="ml-auto">
              {formatChange(latest.kgTenths - first.kgTenths)} since {formatDay(first.date, { month: "short" })}
            </Tag>
          )}
        </div>
        {shown.length > 1 ? (
          <>
            <svg viewBox={`-6 -6 ${W + 12} ${H + 12}`} className="mt-2 w-full overflow-visible" role="img" aria-label={`Weight, ${shown.length} weigh-ins`}>
              {[H / 3, (2 * H) / 3].map((y) => (
                <line key={y} x1="0" x2={W} y1={y} y2={y} stroke="var(--line)" />
              ))}
              <path d={chartPath(values, W, H)} fill="none" stroke="var(--tint)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              {points.length > 0 && <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="5" fill="var(--tint)" />}
            </svg>
            <div className="flex justify-between text-[11px] text-soft">
              {labels.map((e) => (
                <span key={e.date}>{formatDay(e.date, { day: "numeric", month: "short" })}</span>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-2 text-[15px] text-soft">Pésate unos días para ver tu línea.</p>
        )}
      </div>

      <SegmentedLinks items={RANGES.map((r) => ({ href: r === "3m" ? "/weight" : `/weight?range=${r}`, label: r === "all" ? "Todo" : r.replace("m", " m"), active: r === range }))} />

      <WeightForm last={latest?.kgTenths ?? null} />

      {history.length > 0 && (
        <section>
          <h2 className="section-label">Historial</h2>
          <div className="card">
            {history.map((entry, i) => (
              <Row key={entry.date} divider={i > 0} inset="full">
                <span className="flex-1">{formatDay(entry.date, { weekday: "short", day: "numeric", month: "short" })}</span>
                <span className="font-semibold tabular">{formatKg(entry.kgTenths)}</span>
                {entry.delta !== null && entry.delta !== 0 ? (
                  <Tag color={entry.delta < 0 ? "green" : "red"} className="w-14 justify-center">
                    {entry.delta < 0 ? "↓" : "↑"} {formatKg(Math.abs(entry.delta))}
                  </Tag>
                ) : (
                  <span className="w-14" />
                )}
              </Row>
            ))}
          </div>
        </section>
      )}

      <div className="card">
        <Row href="/settings#goals" chevron>
          <IconTile Icon={Target} color="green" />
          <span className="flex-1">Objetivo</span>
          <span className="text-[15px] text-soft">{settings.weightGoalTenths ? `${formatKg(settings.weightGoalTenths)} kg` : "Ponlo"}</span>
        </Row>
      </div>
    </Screen>
  );
}
