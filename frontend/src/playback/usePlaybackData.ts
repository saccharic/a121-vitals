import { useEffect, useMemo, useState } from "react";
import {
  type HeartResult,
  type Stream,
  type Timeline,
  type Window,
  query,
  request,
} from "../api";

function useHeartTimeline(path: string) {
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

export function usePlaybackData({
  recordId,
  session,
  stream,
  subsweep,
  sweep,
  frameIndex,
  onWindowError,
}: {
  recordId: string;
  session: number;
  stream: Stream;
  subsweep: number;
  sweep: number;
  frameIndex: number;
  onWindowError: () => void;
}) {
  const base = `/api/recordings/${recordId}`;
  const streamQuery = useMemo(
    () => ({ session, group: stream.group_index, sensor: stream.sensor_id }),
    [session, stream],
  );
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [overview, setOverview] = useState<{
    path: string;
    data: Window;
  } | null>(null);
  const [loadError, setLoadError] = useState("");
  const heart = useHeartTimeline(
    `${base}/heart/timeline?${query({ ...streamQuery, subsweep })}`,
  );
  const [attempt, setAttempt] = useState(0);
  const options = useMemo(
    () => ({ ...streamQuery, subsweep, sweep_index: sweep }),
    [streamQuery, subsweep, sweep],
  );
  const overviewPath = `${base}/window?${query({ ...options, stop: stream.num_frames, max_frames: 512 })}`;
  const windowCache = useMemo(
    () => new Map<number, Window>(),
    [options, attempt],
  );
  const [, refresh] = useState(0);
  const batchSize = Math.max(
    1,
    Math.min(
      64,
      Math.floor(32768 / stream.subsweeps[subsweep].distance_m.length),
    ),
  );
  const batch = Math.floor(frameIndex / batchSize) * batchSize;
  const window = windowCache.get(batch);
  const row = frameIndex - batch;

  useEffect(() => {
    const controller = new AbortController();
    void request<Timeline>(`${base}/timeline?${query(streamQuery)}`, {
      signal: controller.signal,
    })
      .then((value) => {
        if (!controller.signal.aborted) setTimeline(value);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [base, streamQuery, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    void request<Window>(overviewPath, { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted)
          setOverview({ path: overviewPath, data: value });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [overviewPath, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(
      async () => {
        for (const start of [batch, batch + batchSize]) {
          if (start >= stream.num_frames || windowCache.has(start)) continue;
          const stop = Math.min(stream.num_frames, start + batchSize);
          try {
            const value = await request<Window>(
              `${base}/window?${query({
                ...options,
                start,
                stop,
                max_frames: batchSize,
              })}`,
              { signal: controller.signal },
            );
            if (controller.signal.aborted) return;
            windowCache.set(start, value);
            if (windowCache.size > 6) {
              const oldest = [...windowCache.keys()].find(
                (key) => key !== batch && key !== start,
              );
              if (oldest !== undefined) windowCache.delete(oldest);
            }
            if (start === batch) refresh((count) => count + 1);
          } catch (error) {
            if (!controller.signal.aborted && start === batch) {
              onWindowError();
              setLoadError((error as Error).message);
            }
            return;
          }
        }
      },
      windowCache.has(batch) ? 0 : 28,
    );
    return () => {
      controller.abort();
      globalThis.clearTimeout(timer);
    };
  }, [
    base,
    batch,
    batchSize,
    windowCache,
    options,
    stream.num_frames,
    onWindowError,
  ]);

  return {
    timeline,
    overview: overview?.path === overviewPath ? overview.data : null,
    window,
    row,
    heart,
    frameCsvUrl: `${base}/frame.csv?${query({ ...options, frame_index: frameIndex })}`,
    loadError,
    clearError: () => setLoadError(""),
    retry: () => {
      setLoadError("");
      setAttempt((value) => value + 1);
    },
  };
}
