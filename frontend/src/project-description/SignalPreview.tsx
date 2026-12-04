import { useEffect, useMemo, useRef } from "react";
import {
  chartLayout,
  type ChartLayout,
  PlotAxes,
  usePlotSize,
} from "./PlotAxes";
import record from "./signal-preview.json";

const iqDistance = [
  record.dist[0] - 0.004,
  record.dist.at(-1)! + 0.004,
] as const;
const interpolate = (a: number, b: number, fraction: number) =>
  a + (b - a) * fraction;

function framePosition(time: number) {
  let lo = 0;
  let hi = record.t.length - 1;
  while (hi - lo > 1) {
    const middle = Math.floor((lo + hi) / 2);
    if (record.t[middle] <= time) lo = middle;
    else hi = middle;
  }
  const fraction = Math.max(
    0,
    Math.min(1, (time - record.t[lo]) / (record.t[hi] - record.t[lo])),
  );
  return { lo, hi, fraction };
}

function loopPosition(seconds: number) {
  const time = ((seconds % record.period) + record.period) % record.period;
  const head = framePosition(time);
  if (time >= record.overlap) return { head, tail: null, mix: 1 };

  const progress = time / record.overlap;
  return {
    head,
    tail: framePosition(record.period + time),
    mix: progress * progress * (3 - 2 * progress),
  };
}

function loopValue(
  readFrame: (frame: number) => number,
  { head, tail, mix }: ReturnType<typeof loopPosition>,
) {
  const value = interpolate(
    readFrame(head.lo),
    readFrame(head.hi),
    head.fraction,
  );
  return tail
    ? interpolate(
        interpolate(readFrame(tail.lo), readFrame(tail.hi), tail.fraction),
        value,
        mix,
      )
    : value;
}

function signalPath(domain: number[], values: number[], chart: ChartLayout) {
  return domain
    .map(
      (value, index) =>
        `${index ? "L" : "M"}${chart.x(value).toFixed(1)} ${chart
          .y(values[index])
          .toFixed(1)}`,
    )
    .join("");
}

export default function SignalPreview() {
  const { ref: iqPlot, width: iqWidth, height: iqHeight } = usePlotSize();
  const iqChart = useMemo(
    () =>
      chartLayout(iqWidth, iqHeight, iqDistance, [-6500, 6500], {
        left: 44,
        right: 13,
      }),
    [iqWidth, iqHeight],
  );
  const iTrace = useRef<SVGPathElement>(null);
  const qTrace = useRef<SVGPathElement>(null);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const iPath = iTrace.current!;
    const qPath = qTrace.current!;
    let ticket: number | null = null;
    let start: number | null = null;

    function render(seconds: number) {
      const position = loopPosition(seconds);
      const i = record.dist.map((_, index) =>
        loopValue((frame) => record.i[frame][index], position),
      );
      const q = record.dist.map((_, index) =>
        loopValue((frame) => record.q[frame][index], position),
      );
      iPath.setAttribute("d", signalPath(record.dist, i, iqChart));
      qPath.setAttribute("d", signalPath(record.dist, q, iqChart));
    }

    function update(now: number) {
      start ??= now;
      render((now - start) / 1000);
      ticket = requestAnimationFrame(update);
    }

    function stop() {
      if (ticket !== null) cancelAnimationFrame(ticket);
      ticket = null;
      start = null;
    }

    function restart() {
      stop();
      if (document.hidden) return;
      render(motion.matches ? record.period / 2 : 0);
      if (!motion.matches) ticket = requestAnimationFrame(update);
    }

    document.addEventListener("visibilitychange", restart);
    motion.addEventListener("change", restart);
    restart();
    return () => {
      stop();
      motion.removeEventListener("change", restart);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [iqChart]);

  return (
    <figure
      className="plate plate-paper signal-preview"
      lang="en"
      aria-label="Sample #1 I/Q by distance"
    >
      <div className="sheet">
        <svg
          ref={iqPlot}
          className="chart"
          viewBox={`0 0 ${iqWidth} ${iqHeight}`}
          role="img"
          aria-label="I in blue and Q in brown across distances near the chest"
        >
          <PlotAxes
            chart={iqChart}
            xTicks={[1, 5, 9, 13].map((index) => record.dist[index])}
            yTicks={[-6000, -3000, 0, 3000, 6000]}
            xLabel="Distance (m)"
            yLabel="I/Q values"
            formatX={(value) => value.toFixed(2)}
          />
          <path ref={iTrace} className="trace blue" />
          <path ref={qTrace} className="trace orange" />
        </svg>
      </div>
      <figcaption lang="ko">
        심장 박동에 따른 <strong>흉부 표면의 움직임</strong>
      </figcaption>
    </figure>
  );
}
