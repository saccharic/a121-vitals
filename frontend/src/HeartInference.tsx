import { useEffect, useMemo, useState } from "react";
import {
  type HeartData,
  type HeartResult,
  type Timeline,
  request,
} from "./api";
import { BreathingReadout } from "./Breathing";
import SignalPlot, { type Trace } from "./SignalPlot";

const phaseColor = "#a6c9ff";
const envelopeColor = "#f6b994";
const profileColor = "#c8deab";
const reasons: Record<string, string> = {
  too_short: "심박수를 추정하려면 최소 5초의 기록이 필요합니다.",
  invalid_timing: "시간 기록이 어긋나 정상적인 추정이 어렵습니다.",
  low_frame_rate: "측정 속도가 초당 32프레임보다 높아야 합니다.",
  frame_gap: "기록 중 프레임 간격이 너무 긴 구간이 있습니다.",
  quality_flags: "기록에 신호 포화, 지연 또는 재보정이 표시되어 있습니다.",
  weak_signal:
    "흉부 움직임이나 레이더 반사의 변화가 너무 작아 심박수를 추정하기 어렵습니다.",
  unsupported_subsweep: "심박수를 추정하려면 서브스윕이 필요합니다.",
  memory_limit: "메모리 허용 한도를 넘습니다.",
};

export function useHeartTimeline(path: string) {
  const [reply, setReply] = useState<{
    path: string;
    result?: HeartResult;
    error?: string;
  }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    request<HeartResult>(path, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setReply({ path, result });
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted)
          setReply({ path, error: error.message });
      });
    return () => controller.abort();
  }, [path, attempt]);
  const current = reply?.path === path ? reply : undefined;
  return {
    result: current?.result,
    error: current?.error,
    retry: () => {
      setReply(undefined);
      setAttempt((a) => a + 1);
    },
  };
}

function limits(values: number[]): [number, number] {
  let low = Infinity,
    high = -Infinity;
  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  if (!values.length) return [-1, 1];
  const pad = Math.max((high - low) * 0.08, Math.abs(high) * 1e-4, 1e-6);
  return [low - pad, high + pad];
}

function formatRate(value: number | null | undefined) {
  return value == null ? "—" : value.toFixed(1);
}

// Reduce only the drawing. Keep the full per-frame tracks for the playhead.
// A bucket containing withheld points always breaks that series' line.
function trendPlot(times: number[], data: HeartData) {
  const series = [data.phase_bpm, data.envelope_bpm];
  const stride = Math.ceil(times.length / 1800);
  const colors = [phaseColor, envelopeColor];
  let x = times;
  let display = series;
  if (stride > 1) {
    x = [];
    display = series.map(() => []);
    for (let first = 0; first < times.length; first += stride) {
      const stop = Math.min(first + stride, times.length);
      const indices = new Set([first, stop - 1]);
      const breaks = series.map((values) => {
        let low = Infinity,
          high = -Infinity,
          missing = false;
        let lo = first,
          hi = first;
        for (let i = first; i < stop; i++) {
          const v = values[i];
          if (v === null) {
            missing = true;
            continue;
          }
          if (v < low) {
            low = v;
            lo = i;
          }
          if (v > high) {
            high = v;
            hi = i;
          }
        }
        indices.add(lo);
        indices.add(hi);
        return missing;
      });
      for (const i of [...indices].sort((a, b) => a - b)) {
        x.push(times[i]);
        series.forEach((v, k) => display[k].push(breaks[k] ? null : v[i]));
      }
    }
  }
  let low = Infinity,
    high = -Infinity;
  for (const values of series)
    for (const v of values)
      if (v !== null) {
        low = Math.min(low, v);
        high = Math.max(high, v);
      }
  const yDomain: [number, number] = Number.isFinite(low)
    ? [Math.floor((low - 2) / 5) * 5, Math.ceil((high + 2) / 5) * 5]
    : [48, 150];
  const traces: Trace[] = display.map((values, i) => ({
    values,
    color: colors[i],
    dashed: i === 1,
  }));
  return { x, traces, yDomain };
}

function Candidate({
  kind,
  data,
  frameIndex,
  now,
  duration,
  seek,
}: {
  kind: "A" | "B";
  data: HeartData;
  frameIndex: number;
  now: number;
  duration: number;
  seek: (t: number) => void;
}) {
  const a = kind === "A";
  const values = a ? data.phase : data.envelope;
  const rate = (a ? data.phase_bpm : data.envelope_bpm)[frameIndex];
  // This moving close-up is for viewing the waveform; it never sets the estimator's clock.
  const from = Math.max(0, now - 3),
    to = Math.min(duration, now + 3);
  const first = Math.max(0, Math.floor(from / data.wave_dt_s));
  const stop = Math.min(values.length, Math.floor(to / data.wave_dt_s) + 1);
  const wave = useMemo(() => {
    const y = values.slice(first, stop);
    const x = y.map((_, i) => (first + i) * data.wave_dt_s);
    return {
      x,
      yDomain: limits(y),
      traces: [{ values: y, color: a ? phaseColor : envelopeColor }],
    };
  }, [values, first, stop, data.wave_dt_s, a]);
  return (
    <section
      className={`plot-card heart-step candidate candidate-${kind.toLowerCase()}`}
    >
      <h4>후보 {kind}</h4>
      <div className="cue-rate">
        {formatRate(rate)} <small>bpm</small>
      </div>
      <SignalPlot
        label={`후보 ${kind}의 현재 시각 주변 파형`}
        x={wave.x}
        traces={wave.traces}
        xDomain={[from, to]}
        yDomain={wave.yDomain}
        cursor={now}
        onSelect={seek}
        height={130}
      />
      <div className="plot-footer">
        <span>{a ? "위상 (rad)" : "포락선 (상대값, envelope)"}</span>
        <span>시간 (초)</span>
      </div>
    </section>
  );
}

export function ChestSummary({
  data,
  breathing,
  distances,
  timeLabel,
  frameIndex,
  pending,
}: {
  data: HeartData | null;
  breathing: Timeline["breathing"];
  distances: number[];
  timeLabel: string;
  frameIndex: number;
  pending: boolean;
}) {
  const profile = useMemo(() => {
    if (!data) return [];
    const neighbors = new Set(data.neighbors);
    return [
      { values: data.profile, color: profileColor },
      {
        values: data.profile.map((v, i) => (neighbors.has(i) ? v : null)),
        color: "#f5f5f7",
        mode: "markers" as const,
      },
    ];
  }, [data]);
  const profileRange = useMemo<[number, number]>(
    () => [0, (data?.profile.reduce((m, v) => Math.max(m, v), 1) ?? 1) * 1.05],
    [data],
  );
  const bpm = data?.bpm[frameIndex];
  return (
    <div className="chest-summary">
      <section className="plot-card heart-step chest-location">
        <div className="plot-title">
          <h4>흉부 추정 위치</h4>
          {data && (
            <strong>
              {distances[data.center].toFixed(2)} <small>m</small>
            </strong>
          )}
        </div>
        {data ? (
          <>
            <SignalPlot
              label="거리별 반사 세기와 추정 흉부 위치"
              x={distances}
              traces={profile}
              xDomain={[distances[0], distances[distances.length - 1]]}
              yDomain={profileRange}
              cursor={distances[data.center]}
              height={134}
            />
            <div className="plot-footer">
              <span>반사 세기 중앙값</span>
              <span>거리 (m)</span>
            </div>
          </>
        ) : (
          <p>{pending ? "흉부 위치 계산 중" : "흉부 위치 추정 불가"}</p>
        )}
      </section>
      <section
        className="plot-card vitals-readout"
        aria-label="현재 심박수와 호흡수"
      >
        <span className="vitals-time">현재 {timeLabel}</span>
        <div className="vitals-values">
          <div className="vital-value">
            <span>심박수</span>
            <strong>
              {formatRate(bpm)}
              {bpm != null && <small> bpm</small>}
            </strong>
            {bpm == null && (
              <span className="vital-status">
                {data ? "판정 보류" : pending ? "계산 중" : "추정 불가"}
              </span>
            )}
          </div>
          <BreathingReadout data={breathing} frameIndex={frameIndex} />
        </div>
      </section>
    </div>
  );
}

export function CandidateComparison({
  data,
  reason,
  error,
  onRetry,
  times,
  frameIndex,
  now,
  duration,
  seek,
}: {
  data: HeartData | null;
  reason?: string | null;
  error?: string;
  onRetry: () => void;
  times: number[];
  frameIndex: number;
  now: number;
  duration: number;
  seek: (t: number) => void;
}) {
  const history = useMemo(() => data && trendPlot(times, data), [times, data]);
  const a = data?.phase_bpm[frameIndex],
    b = data?.envelope_bpm[frameIndex],
    bpm = data?.bpm[frameIndex];
  const difference = a == null || b == null ? null : Math.abs(a - b);
  return (
    <section
      className="viewer-widget candidate-widget"
      aria-label="심박 후보 비교"
    >
      {!data || !history ? (
        <div className="waiting-panel" role="status">
          {error ??
            (reason
              ? (reasons[reason] ?? "이 기록에서 심박을 추정할 수 없습니다.")
              : "심박 파형을 불러오고 있습니다.")}
          {error && (
            <button className="text-link" onClick={onRetry}>
              다시 불러오기
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="heart-candidates">
            <Candidate
              kind="A"
              data={data}
              frameIndex={frameIndex}
              now={now}
              duration={duration}
              seek={seek}
            />
            <Candidate
              kind="B"
              data={data}
              frameIndex={frameIndex}
              now={now}
              duration={duration}
              seek={seek}
            />
          </div>
          <section className="plot-card heart-step heart-agreement">
            <div className="plot-title">
              <h4>심박수 후보 간 차이</h4>
              <strong>{bpm != null ? "일치" : "판정 보류"}</strong>
            </div>
            <p>
              {difference === null
                ? "현재 시각에는 두 후보를 모두 읽을 수 없습니다."
                : `후보 A와 후보 B의 차이: ${difference.toFixed(2)} bpm (기준 ${data.tolerance_bpm} bpm)`}
            </p>
            <div className="heart-legend">
              <span>
                <i className="key-phase" />
                후보 A
              </span>
              <span>
                <i className="key-envelope" />
                후보 B
              </span>
            </div>
            <SignalPlot
              label="전체 기록의 후보 A와 후보 B 심박수"
              {...history}
              xDomain={[0, duration]}
              cursor={now}
              onSelect={seek}
              height={185}
            />
            <div className="plot-footer">
              <span>심박수 (bpm)</span>
              <span>기록 시간 (초)</span>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
