import { useMemo } from "react";
import { type Timeline } from "../api";
import SignalPlot, { type Trace } from "./SignalPlot";

type BreathingData = Timeline["breathing"];

const unavailableLabels: Record<
  NonNullable<BreathingData["reason"]>,
  string
> = {
  missing_settings: "호흡 분석을 사용하려면 서버를 다시 실행해 주세요.",
  invalid_settings: "저장된 호흡 설정을 읽을 수 없어요.",
  unsupported_settings: "이 기록의 설정으로는 호흡수를 추정할 수 없어요.",
  invalid_timing: "기록 시간에 문제가 있어요.",
  too_short: "호흡 분석에는 더 긴 기록이 필요해요.",
};
const stateLabels: Record<string, string> = {
  no_presence: "감지된 사람 없음",
  motion: "움직임 감지",
  finding_distance: "거리 확인 중",
  warming_up: "호흡 분석 준비 중",
};
const qualityLabels: Record<
  NonNullable<BreathingData["quality_warnings"]>[number],
  string
> = {
  invalid_timing: "프레임 시간 오류",
  irregular_intervals: "프레임 간격 불규칙",
  data_saturated: "신호 포화",
  frame_delayed: "프레임 지연",
  calibration_needed: "재보정 필요",
};

export function BreathingReadout({
  data,
  frameIndex,
}: {
  data: BreathingData;
  frameIndex: number;
}) {
  const rate = data.rates[frameIndex];
  const status = data.reason
    ? unavailableLabels[data.reason]
    : (stateLabels[data.states[frameIndex]] ?? "호흡수 추정 불가");
  const warnings = data.quality_warnings ?? [];

  return (
    <div className="vital-value">
      <span>호흡수</span>
      <strong>
        {rate == null ? "—" : rate.toFixed(1)}
        {rate != null && <small> 회/분</small>}
      </strong>
      {rate == null && <span className="vital-status">{status}</span>}
      {warnings.length > 0 && (
        <span className="vital-status vital-warning">
          기록 상태를 확인해 주세요.{" "}
          {warnings.map((warning) => qualityLabels[warning]).join(" · ")}
        </span>
      )}
    </div>
  );
}

function breathingPlot(times: number[], rates: BreathingData["rates"]) {
  const stride = Math.max(1, Math.ceil(times.length / 1800));
  const x: number[] = [];
  const values: (number | null)[] = [];
  let low = Infinity;
  let high = -Infinity;

  for (const [index, rate] of rates.entries()) {
    if (rate === null) {
      if (index > 0 && rates[index - 1] !== null) {
        x.push(times[index]);
        values.push(null);
      }
      continue;
    }
    low = Math.min(low, rate);
    high = Math.max(high, rate);
    // Always keep both ends of a valid run so missing estimates leave a gap.
    if (
      index % stride === 0 ||
      rates[index - 1] == null ||
      rates[index + 1] == null
    ) {
      x.push(times[index]);
      values.push(rate);
    }
  }

  if (!Number.isFinite(low)) return null;
  const step = 5 * Math.max(1, Math.ceil((high - low + 2) / 20));
  const bottom = Math.max(0, Math.floor((low - 1) / step) * step);
  const top = Math.ceil((high + 1) / step) * step;
  const yDomain: [number, number] = [bottom, top];
  const yTicks = Array.from(
    { length: (top - bottom) / step + 1 },
    (_, index) => [bottom + index * step] as const,
  );
  const traces: Trace[] = [{ color: "#d7bbf5", values }];
  return { x, traces, yDomain, yTicks };
}

export function BreathingTrend({
  data,
  times,
  now,
  duration,
  seek,
}: {
  data: BreathingData;
  times: number[];
  now: number;
  duration: number;
  seek: (time: number) => void;
}) {
  const history = useMemo(
    () => (data.reason === null ? breathingPlot(times, data.rates) : null),
    [data, times],
  );
  if (!history) return null;

  return (
    <section className="viewer-widget" aria-label="Acconeer 호흡수 추이">
      <div className="plot-card">
        <div className="plot-title">
          <h4>호흡수 · Acconeer Exptool 제공</h4>
          {data.window_s != null && (
            <span>
              {data.settings_source === "default" && "기본 설정 · "}
              분석 구간 {data.window_s}초
            </span>
          )}
        </div>
        <SignalPlot
          label="전체 기록의 Acconeer 호흡수"
          {...history}
          xDomain={[0, duration]}
          cursor={now}
          onSelect={seek}
          height={185}
        />
        <div className="plot-footer">
          <span>호흡수 (회/분)</span>
          <span>기록 시간 (초)</span>
        </div>
      </div>
    </section>
  );
}
