import { lazy, Suspense, useMemo } from "react";
import type { Stream, Window } from "../api";
import { formatNumber } from "./signalMetrics";

const PlotlyHeatmap = lazy(() => import("./PlotlyHeatmap"));

export default function RecordingInspection({
  stream,
  libraryVersion,
  subsweep,
  sweep,
  changeSelection,
  frameCsvUrl,
  frameIndex,
  window,
  row,
  overview,
  overviewAxis,
  sourceAxis,
}: {
  stream: Stream;
  libraryVersion: string;
  subsweep: number;
  sweep: number;
  changeSelection: (subsweep: number, sweep: number) => void;
  frameCsvUrl: string;
  frameIndex: number;
  window?: Window;
  row: number;
  overview: Window;
  overviewAxis: number[];
  sourceAxis: string;
}) {
  const distances = stream.subsweeps[subsweep].distance_m;
  return (
    <section className="inspection">
      <h4>기록 설정 및 원본 데이터</h4>
      <div className="inspection-body">
        <p className="hint">
          {stream.num_frames.toLocaleString()} 프레임 · {stream.frame_shape[0]}{" "}
          스윕/프레임 · Exploration Tool {libraryVersion}
        </p>
        <div className="inspection-options">
          <label>
            서브스윕
            <select
              value={subsweep}
              onChange={(event) =>
                changeSelection(Number(event.target.value), sweep)
              }
            >
              {stream.subsweeps.map((sub) => (
                <option key={sub.index} value={sub.index}>
                  {sub.index}
                </option>
              ))}
            </select>
          </label>
          <label>
            스윕
            <select
              value={sweep}
              onChange={(event) =>
                changeSelection(subsweep, Number(event.target.value))
              }
            >
              {Array.from({ length: stream.frame_shape[0] }, (_, index) => (
                <option key={index} value={index}>
                  {index}
                </option>
              ))}
            </select>
          </label>
          <a className="button secondary" href={frameCsvUrl} download>
            현재 프레임 CSV
          </a>
        </div>
        <p className="hint">
          포화 {stream.flag_counts.data_saturated ?? 0} · 지연{" "}
          {stream.flag_counts.frame_delayed ?? 0} · 보정 필요{" "}
          {stream.flag_counts.calibration_needed ?? 0} 프레임
        </p>
        {!!stream.warnings.length && (
          <ul className="hint">
            {stream.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
        {window && (
          <div className="data-table">
            <table>
              <caption>
                프레임 {frameIndex} · 스윕 {sweep}
              </caption>
              <thead>
                <tr>
                  <th scope="col">거리 (m)</th>
                  <th scope="col">I</th>
                  <th scope="col">Q</th>
                  <th scope="col">위상 (rad)</th>
                  <th scope="col">진폭</th>
                </tr>
              </thead>
              <tbody>
                {distances.map((distance, index) => (
                  <tr key={index}>
                    <td>{formatNumber(distance, 4)}</td>
                    <td>{window.i[row][index]}</td>
                    <td>{window.q[row][index]}</td>
                    <td>{formatNumber(window.phase[row][index], 4)}</td>
                    <td>{formatNumber(window.amplitude[row][index], 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h4>거리–시간 위상 지도</h4>
        <Suspense
          fallback={<p className="hint">위상 지도를 불러오는 중입니다.</p>}
        >
          <PhaseMap
            overview={overview}
            times={overviewAxis}
            axisLabel={sourceAxis}
          />
        </Suspense>
      </div>
    </section>
  );
}

function PhaseMap({
  overview,
  times,
  axisLabel,
}: {
  overview: Window;
  times: number[];
  axisLabel: string;
}) {
  const data = useMemo(
    () => [
      {
        type: "heatmap" as const,
        x: times,
        y: overview.distance_m,
        z: overview.distance_m.map((_, index) =>
          overview.phase.map((row) => row[index]),
        ),
        colorscale: "RdBu" as const,
        zmin: -Math.PI,
        zmax: Math.PI,
        colorbar: { thickness: 9, title: { text: "rad" } },
      },
    ],
    [overview, times],
  );
  const layout = useMemo(
    () => ({
      xaxis: { title: { text: axisLabel } },
      yaxis: { title: { text: "거리 (m)" } },
    }),
    [axisLabel],
  );
  return (
    <PlotlyHeatmap
      data={data}
      layout={layout}
      label="거리와 시간에 따른 위상 지도"
      revision="phase-map"
    />
  );
}
