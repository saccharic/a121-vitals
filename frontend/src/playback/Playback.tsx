import { useCallback, useEffect, useMemo, useState } from "react";
import type { Recording, Stream } from "../api";
import { BreathingTrend } from "./Breathing";
import DistanceHistory from "./DistanceHistory";
import { CandidateComparison } from "./HeartInference";
import RecordingInspection from "./RecordingInspection";
import DistanceProfiles from "./DistanceProfiles";
import VitalsSummary from "./VitalsSummary";
import { type Metric, formatNumber } from "./signalMetrics";
import { usePlaybackData } from "./usePlaybackData";

function closest(values: number[], target: number) {
  let left = 0;
  let right = values.length - 1;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (values[mid] < target) left = mid + 1;
    else right = mid;
  }
  return left > 0 && target - values[left - 1] < values[left] - target
    ? left - 1
    : left;
}

export default function Playback({
  record,
  onReady,
  onError,
}: {
  record: Recording;
  onReady: () => void;
  onError: (message: string) => void;
}) {
  const streams = useMemo(
    () =>
      record.summary.sessions.flatMap((session) =>
        session.streams
          .filter((stream) => stream.num_frames > 0)
          .map((stream) => ({
            session: session.session_index,
            stream,
          })),
      ),
    [record],
  );
  const [streamIndex, setStreamIndex] = useState(0);
  const { session, stream } = streams[streamIndex];
  return (
    <>
      {streams.length > 1 && (
        <label className="stream-select">
          기록 스트림
          <select
            value={streamIndex}
            onChange={(event) => setStreamIndex(Number(event.target.value))}
          >
            {streams.map(({ session, stream }, index) => (
              <option key={index} value={index}>
                세션 {session} · 그룹 {stream.group_index} · 센서{" "}
                {stream.sensor_id}
              </option>
            ))}
          </select>
        </label>
      )}
      <Player
        key={streamIndex}
        recordId={record.id}
        session={session}
        stream={stream}
        libraryVersion={record.summary.recording_library_version}
        onReady={onReady}
        onError={onError}
      />
    </>
  );
}

function Player({
  recordId,
  session,
  stream,
  libraryVersion,
  onReady,
  onError,
}: {
  recordId: string;
  session: number;
  stream: Stream;
  libraryVersion: string;
  onReady: () => void;
  onError: (message: string) => void;
}) {
  const [subsweep, setSubsweep] = useState(0);
  const [sweep, setSweep] = useState(0);
  const distances = stream.subsweeps[subsweep].distance_m;
  const [point, setPoint] = useState(() => Math.floor(distances.length / 2));
  const [frameIndex, setFrameIndex] = useState(0);
  const [playbackStart, setPlaybackStart] = useState<number | null>(null);
  const playing = playbackStart !== null;
  const [activated, setActivated] = useState(false);
  const [metric, setMetric] = useState<Metric>("amplitude");
  const [showDetail, setShowDetail] = useState(false);
  const stopPlayback = useCallback(() => setPlaybackStart(null), []);
  const {
    timeline,
    overview,
    window,
    row,
    heart,
    frameCsvUrl,
    loadError,
    clearError,
    retry,
  } = usePlaybackData({
    recordId,
    session,
    stream,
    subsweep,
    sweep,
    frameIndex,
    onWindowError: stopPlayback,
  });
  const reliableTime = stream.non_increasing_intervals === 0;

  const dataReady = !!timeline && !!window && !!overview;
  useEffect(() => {
    if (dataReady) {
      setActivated(true);
      onReady();
    }
  }, [dataReady, onReady]);
  useEffect(() => {
    if (loadError) onError(loadError);
  }, [loadError, onError]);

  useEffect(() => {
    if (playbackStart === null || !timeline) return;
    let animation: number;
    const startWall = performance.now();
    const times = timeline.elapsed_s;
    const last = times[times.length - 1];
    const startTime = times[playbackStart];
    function tick(now: number) {
      const target = Math.min(last, startTime + (now - startWall) / 1000);
      setFrameIndex(closest(times, target));
      if (target < last) animation = requestAnimationFrame(tick);
      else setPlaybackStart(null);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [playbackStart, timeline]);

  const times = timeline?.elapsed_s ?? [];
  const lastFrame = stream.num_frames - 1;
  const duration = times[lastFrame] ?? 0;
  const now = reliableTime ? (times[frameIndex] ?? 0) : frameIndex;
  const timelineEnd = reliableTime ? duration : lastFrame;
  const heartData = heart.result?.reason === null ? heart.result : null;
  const sourceAxis = reliableTime ? "기록 시간 (초)" : "프레임 번호";
  function retryLoading() {
    onError("");
    retry();
  }

  function seek(value: number) {
    setPlaybackStart(null);
    setFrameIndex(reliableTime ? closest(times, value) : Math.round(value));
  }

  function togglePlaying() {
    if (playing) setPlaybackStart(null);
    else {
      const start = frameIndex === lastFrame ? 0 : frameIndex;
      setFrameIndex(start);
      setPlaybackStart(start);
    }
  }

  function changeSelection(nextSubsweep: number, nextSweep: number) {
    setPlaybackStart(null);
    if (loadError) {
      clearError();
      onError("");
    }
    setSubsweep(nextSubsweep);
    setSweep(nextSweep);
    if (nextSubsweep !== subsweep)
      setPoint(
        Math.floor(stream.subsweeps[nextSubsweep].distance_m.length / 2),
      );
  }

  if (!timeline || !overview || (!window && !activated)) {
    return (
      <div className="waiting-panel" role="status">
        <div>
          <strong className={loadError ? "status-failed" : undefined}>
            {loadError ? "재생 준비 실패" : "재생 준비 중"}
          </strong>
          {loadError && (
            <p>
              <button className="text-link" onClick={retryLoading}>
                다시 불러오기
              </button>
            </p>
          )}
        </div>
      </div>
    );
  }

  const overviewAxis = reliableTime
    ? overview.elapsed_s
    : overview.frame_indices;
  return (
    <div className="viewer">
      <section
        className="viewer-widget playback-widget"
        aria-label="재생 및 거리별 측정값"
      >
        <div className="player-controls">
          <button
            className="button primary play-button"
            aria-label={playing ? "일시정지" : "재생"}
            disabled={!reliableTime || lastFrame < 1 || (!window && !playing)}
            onClick={togglePlaying}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>{" "}
            {playing ? "일시정지" : "재생"}
          </button>
          <div className="timeline-control">
            <input
              type="range"
              aria-label={sourceAxis}
              min={0}
              max={timelineEnd || 1}
              step={reliableTime ? "any" : 1}
              value={now}
              disabled={lastFrame < 1}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <div className="timeline-labels">
              <span>{reliableTime ? "0.00초" : "프레임 0"}</span>
              <span>
                {reliableTime
                  ? `${formatNumber(duration)}초`
                  : `프레임 ${lastFrame}`}
              </span>
            </div>
          </div>
          <div className="playback-time">
            <strong>
              {reliableTime ? `${formatNumber(now)}초` : `#${frameIndex}`}
            </strong>
          </div>
        </div>

        {!reliableTime && (
          <p className="quality-note">
            프레임 시간이 겹치거나 순서가 뒤바뀌었어요.
          </p>
        )}
        {loadError && (
          <p className="quality-note">
            재생 구간을 불러오지 못했어요.{" "}
            <button className="text-link" onClick={retryLoading}>
              다시 불러오기
            </button>
          </p>
        )}

        {stream.subsweeps.length > 1 && (
          <label className="stream-select">
            분석 서브스윕
            <select
              value={subsweep}
              onChange={(event) =>
                changeSelection(Number(event.target.value), sweep)
              }
            >
              {stream.subsweeps.map((s) => (
                <option key={s.index} value={s.index}>
                  {s.index}
                </option>
              ))}
            </select>
          </label>
        )}
        {!window && (
          <span className="hint" role="status">
            구간 불러오는 중
          </span>
        )}
        <DistanceProfiles
          distances={distances}
          window={window}
          row={row}
          selectedDistance={distances[point]}
          maxAmplitude={timeline.max_amplitude}
          onSelect={(value) => setPoint(closest(distances, value))}
        />

        <VitalsSummary
          data={heartData}
          breathing={timeline.breathing}
          pending={!heart.result && !heart.error}
          distances={distances}
          frameIndex={frameIndex}
          timeLabel={
            reliableTime ? `${formatNumber(now)}초` : `프레임 ${frameIndex}`
          }
        />
      </section>
      <CandidateComparison
        data={heartData}
        reason={heart.result?.reason}
        error={heart.error}
        onRetry={heart.retry}
        times={timeline.elapsed_s}
        frameIndex={frameIndex}
        now={reliableTime ? now : 0}
        duration={reliableTime ? duration : 0}
        seek={seek}
      />
      {reliableTime && (
        <BreathingTrend
          data={timeline.breathing}
          times={timeline.elapsed_s}
          now={now}
          duration={duration}
          seek={seek}
        />
      )}

      <details
        className="viewer-widget details-widget"
        open={showDetail}
        onToggle={(event) => setShowDetail(event.currentTarget.open)}
      >
        <summary>세부 데이터</summary>
        {showDetail && (
          <div className="details-content">
            <DistanceHistory
              overview={overview}
              times={overviewAxis}
              sourceAxis={sourceAxis}
              timelineEnd={timelineEnd}
              now={now}
              seek={seek}
              point={point}
              setPoint={setPoint}
              metric={metric}
              setMetric={setMetric}
              maxAmplitude={timeline.max_amplitude}
            />
            <RecordingInspection
              stream={stream}
              libraryVersion={libraryVersion}
              subsweep={subsweep}
              sweep={sweep}
              changeSelection={changeSelection}
              frameCsvUrl={frameCsvUrl}
              frameIndex={frameIndex}
              window={window}
              row={row}
              overview={overview}
              overviewAxis={overviewAxis}
              sourceAxis={sourceAxis}
            />
          </div>
        )}
      </details>
    </div>
  );
}
