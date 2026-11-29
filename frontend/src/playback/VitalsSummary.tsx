import { useMemo } from "react";
import type { HeartData, Timeline } from "../api";
import { BreathingReadout } from "./Breathing";
import SignalPlot from "./SignalPlot";
import { formatNumber } from "./signalMetrics";

export default function VitalsSummary({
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
      { values: data.profile, color: "#c8deab" },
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
              {formatNumber(bpm, 1)}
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
