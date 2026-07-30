import {
  CartesianGrid,
  ReferenceLine,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { TIER_DOT } from "../../components/ui/RiskBadge";
import { useElementWidth } from "../../lib/useElementWidth";
import { TIER_LABELS, type UseCase } from "../../types/domain";

const CHART_HEIGHT = 380;

interface Point {
  x: number;
  y: number;
  z: number;
  uc: UseCase;
}

/**
 * Value/effort matrix.
 *
 * Two presentation decisions worth naming. Dots are sized by the *lower* of the
 * two confidences, so a small dot means "we are not sure where this belongs" —
 * which is more honest than sizing by value and implying precision the estimate
 * does not have. And points are jittered deterministically: on a 5x5 integer
 * grid a dozen use cases collide, and a hidden dot is a use case nobody
 * discusses in the meeting.
 */
export function ValueEffortMatrix({
  useCases,
  onSelect,
}: {
  useCases: UseCase[];
  onSelect: (id: string) => void;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();

  const points: Point[] = useCases.map((uc) => ({
    x: uc.implementationEffort + jitter(uc.id, 0),
    y: uc.businessValue + jitter(uc.id, 1),
    z: Math.min(uc.confidenceValue, uc.confidenceEffort),
    uc,
  }));

  return (
    <div ref={ref} className="relative" style={{ height: CHART_HEIGHT }}>
      <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-2 grid-rows-2">
        <Quadrant label="Quick wins" position="top-left" />
        <Quadrant label="Strategic bets" position="top-right" />
        <Quadrant label="Fill-ins" position="bottom-left" />
        <Quadrant label="Question marks" position="bottom-right" />
      </div>

      {width > 0 ? (
        <ScatterChart
          width={width}
          height={CHART_HEIGHT}
          margin={{ top: 16, right: 24, bottom: 32, left: 8 }}
        >
          <CartesianGrid stroke="#E7E5E4" strokeDasharray="2 4" />
          <XAxis
            type="number"
            dataKey="x"
            name="Implementation effort"
            domain={[0.5, 5.5]}
            ticks={[1, 2, 3, 4, 5]}
            tick={{ fontSize: 11, fill: "#79716B" }}
            stroke="#D6D3D1"
            label={{
              value: "Implementation effort  →  harder",
              position: "insideBottom",
              offset: -18,
              style: { fontSize: 11, fill: "#79716B" },
            }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Business value"
            domain={[0.5, 5.5]}
            ticks={[1, 2, 3, 4, 5]}
            tick={{ fontSize: 11, fill: "#79716B" }}
            stroke="#D6D3D1"
            label={{
              value: "Business value  →",
              angle: -90,
              position: "insideLeft",
              offset: 16,
              style: { fontSize: 11, fill: "#79716B", textAnchor: "middle" },
            }}
          />
          <ZAxis type="number" dataKey="z" range={[60, 260]} name="Confidence" />
          <ReferenceLine x={3} stroke="#D6D3D1" />
          <ReferenceLine y={3} stroke="#D6D3D1" />
          <Tooltip
            cursor={{ strokeDasharray: "3 3", stroke: "#D6D3D1" }}
            content={<MatrixTooltip />}
          />
          <Scatter
            data={points}
            isAnimationActive={false}
            onClick={(p: unknown) => {
              const point = p as { uc?: UseCase };
              if (point?.uc) onSelect(point.uc.id);
            }}
            shape={(props: unknown) => <Dot {...(props as DotProps)} />}
          />
        </ScatterChart>
      ) : null}
    </div>
  );
}

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: Point;
  size?: number;
}

function Dot({ cx, cy, payload }: DotProps) {
  if (cx == null || cy == null || !payload) return null;
  const uc = payload.uc;
  // Radius encodes confidence: 6px at 50%, 11px at 100%.
  const r = 6 + (Math.min(100, Math.max(0, payload.z)) / 100) * 5;
  return (
    <g style={{ cursor: "pointer" }}>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={TIER_DOT[uc.aiActTier]}
        fillOpacity={0.18}
        stroke={TIER_DOT[uc.aiActTier]}
        strokeWidth={1.5}
      />
    </g>
  );
}

function MatrixTooltip({ active, payload }: { active?: boolean; payload?: unknown[] }) {
  if (!active || !payload?.length) return null;
  const point = (payload[0] as { payload?: Point })?.payload;
  if (!point) return null;
  const uc = point.uc;

  return (
    <div className="max-w-64 rounded-lg border border-line bg-surface px-3 py-2.5">
      <p className="text-xs font-medium leading-snug text-ink">{uc.titleEn}</p>
      <p className="mt-1 text-[11px] text-ink-subtle">{uc.department}</p>
      <dl className="mt-2 space-y-0.5 text-[11px] text-ink-muted">
        <div className="flex justify-between gap-4">
          <dt>Value</dt>
          <dd className="tabular">{uc.businessValue}/5 · {uc.confidenceValue}%</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Effort</dt>
          <dd className="tabular">
            {uc.implementationEffort}/5 · {uc.confidenceEffort}%
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Risk tier</dt>
          <dd style={{ color: TIER_DOT[uc.aiActTier] }}>
            {TIER_LABELS[uc.aiActTier]}
          </dd>
        </div>
      </dl>
      <p className="mt-2 border-t border-line pt-1.5 text-[10px] text-ink-subtle">
        Dot size shows the lower of the two confidences. Click to open.
      </p>
    </div>
  );
}

function Quadrant({
  label,
  position,
}: {
  label: string;
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}) {
  const align: Record<typeof position, string> = {
    "top-left": "items-start justify-start",
    "top-right": "items-start justify-end",
    "bottom-left": "items-end justify-start",
    "bottom-right": "items-end justify-end",
  } as const;

  return (
    <div className={`flex ${align[position]} p-3`}>
      <span className="label-caps text-ink-subtle/70">{label}</span>
    </div>
  );
}

/**
 * Deterministic ±0.18 offset derived from the id, so a use case sits in the
 * same place on every render and after a reload.
 */
function jitter(id: string, salt: number): number {
  let h = salt * 2654435761;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h % 1000) / 1000 - 0.5) * 0.36;
}
