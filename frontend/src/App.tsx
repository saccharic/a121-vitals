import {
  Component,
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import licenseText from "../../LICENSE?raw";
import {
  type AnalysisStage,
  type Recording,
  request,
  requirePlaybackServer,
} from "./api";
import Playback from "./playback/Playback";
import ProjectDescription from "./project-description/ProjectDescription";

const SOURCE = "https://github.com/saccharic/a121-vitals";
const LICENSE_DOWNLOAD = `data:text/plain;charset=utf-8,${encodeURIComponent(licenseText)}`;
const SAMPLE_DRAG_TYPE = "application/x-a121-sample";
const SAMPLES = [
  { id: 1, date: "2026-11-09", dateLabel: "2026년 11월 9일" },
  { id: 2, date: "2026-11-19", dateLabel: "2026년 11월 19일" },
] as const;
const stageNames = {
  reading: "파일 확인",
  signals: "신호 계산",
  breathing: "재생 준비",
  heart: "심박 후보 계산",
};

type PlaybackEntry = { key: string; record: Recording };
type SampleNumber = (typeof SAMPLES)[number]["id"];

function openRecording(job: string, selection: File | SampleNumber) {
  const parameters = new URLSearchParams({ job });
  if (typeof selection === "number") {
    return request<Recording>(
      `/api/examples/sample/${selection}?${parameters}`,
      {
        method: "POST",
      },
    );
  }
  parameters.set("filename", selection.name);
  return request<Recording>(`/api/recordings?${parameters}`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: selection,
  });
}

function discard(record: Recording | null, keepId?: string) {
  if (record && record.source !== "sample" && record.id !== keepId) {
    void request(`/api/recordings/${record.id}`, { method: "DELETE" }).catch(
      () => {},
    );
  }
}

function MeasurementGuide({
  busy,
  children,
  onOpenSample,
}: {
  busy: boolean;
  children: ReactNode;
  onOpenSample: (id: SampleNumber) => void;
}) {
  return (
    <section
      className="viewer-widget measurement-guide"
      aria-labelledby="measurement-guide-title"
    >
      <div className="guide-instructions">
        <h2 id="measurement-guide-title">데이터 측정 가이드</h2>
        <ol>
          <li>
            <h3>레이더를 흉부 높이에 고정하기</h3>
            <p>
              레이더 센서가 흉부 정면을 향하게 두고, 센서와 흉부 사이 거리를
              0.3m ~ 0.5m 정도로 조정해주세요.
            </p>
          </li>
          <li>
            <h3>Sparse IQ 데이터 얻기</h3>
            <p>
              Acconeer사가 제공하는 Exploration Tool 또는 별도의 소프트웨어를
              활용하여 흉부로부터의 sparse IQ 데이터를 기록하고 .h5 또는 .hdf5
              파일로 변환해주세요.
            </p>
          </li>
          <li>
            <h3>기록 열기</h3>
            <p>
              “파일 선택” 버튼을 누르거나 점선 영역에 파일을 끌어다 놓아
              업로드해주세요.
            </p>
          </li>
        </ol>
      </div>
      <div className="guide-sources">
        {children}
        <div className="sample-card">
          <p className="sample-intro">
            측정 데이터가 없어도 괜찮습니다.
            <br />
            샘플 데이터로 직접 확인해 보세요.
          </p>
          {SAMPLES.map(({ id, date, dateLabel }) => (
            <Fragment key={id}>
              <button
                className="button primary guide-sample"
                aria-describedby={`sample-date-${id}`}
                disabled={busy}
                onClick={() => onOpenSample(id)}
                draggable={!busy}
                onDragStart={(event) => {
                  event.dataTransfer.setData(SAMPLE_DRAG_TYPE, String(id));
                  event.dataTransfer.effectAllowed = "copy";
                }}
              >
                <Icon type="sample" /> 샘플 #{id} 열기
              </button>
              <p className="sample-date" id={`sample-date-${id}`}>
                <time dateTime={date}>{dateLabel}</time> 측정된 샘플 데이터
              </p>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

function Icon({ type }: { type: "upload" | "sample" }) {
  const paths = {
    upload: "M12 15V4m-4 4 4-4 4 4M4 15v5h16v-5",
    sample: "M6 3h8l4 4v14H6z M14 3v5h4M9 15h1l2-4 2 6 1-2h1",
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={paths[type]} />
    </svg>
  );
}

class PlaybackBoundary extends Component<{
  children: ReactNode;
  onFailure: () => void;
}> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailure();
  }

  render() {
    return this.state.failed ? (
      <div className="waiting-panel">
        <strong className="status-failed">재생 준비 실패</strong>
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function App() {
  const [active, setActive] = useState<PlaybackEntry | null>(null);
  const [pending, setPending] = useState<PlaybackEntry | null>(null);
  const [openingName, setOpeningName] = useState<string | null>(null);
  const [job, setJob] = useState<string | null>(null);
  const [stage, setStage] = useState<AnalysisStage>("reading");
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const uploading = useRef(false);
  const record = active?.record ?? null;
  const busy = openingName !== null || pending !== null;
  const recordName = openingName ?? pending?.record.name;
  const chooseFile = () => input.current?.click();

  function returnToGuide() {
    setActive(null);
    setReady(false);
    setDragging(false);
    setError("");
    discard(record);
    window.scrollTo(0, 0);
  }

  const markReady = useCallback(() => setReady(true), []);
  const viewerError = useCallback((message: string) => setError(message), []);
  const playbackFailed = useCallback(() => {
    setReady(false);
    setError("파일을 표시하지 못했어요. 파일을 다시 열어주세요.");
  }, []);
  const activatePending = useCallback(() => {
    if (!pending) return;
    setActive(pending);
    setPending(null);
    setReady(true);
    setError("");
    discard(record, pending.record.id);
  }, [pending, record]);
  const pendingError = useCallback(
    (message: string) => {
      if (!pending || !message) return;
      setPending(null);
      setError(message);
      discard(pending.record, record?.id);
    },
    [pending, record],
  );
  const pendingFailed = useCallback(
    () => pendingError("파일을 표시하지 못했어요. 파일을 다시 열어주세요."),
    [pendingError],
  );

  useEffect(() => {
    function releaseUploads(event: PageTransitionEvent) {
      // Keep uploads available when the browser caches this page.
      if (event.persisted) return;
      for (const entry of [active, pending]) {
        if (entry?.record.source === "upload") {
          void request(`/api/recordings/${entry.record.id}`, {
            method: "DELETE",
            keepalive: true,
          }).catch(() => {});
        }
      }
    }
    window.addEventListener("pagehide", releaseUploads);
    return () => window.removeEventListener("pagehide", releaseUploads);
  }, [active, pending]);

  useEffect(() => {
    if (!job) return;
    const controller = new AbortController();
    let timer: number;
    async function poll() {
      try {
        const result = await request<{ stage: AnalysisStage | null }>(
          `/api/analysis-progress/${job}`,
          { signal: controller.signal },
        );
        if (result.stage && !controller.signal.aborted) setStage(result.stage);
      } catch {
        // The upload request reports terminal errors.
      }
      if (!controller.signal.aborted) timer = window.setTimeout(poll, 250);
    }
    void poll();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [job]);

  async function load(selection: File | SampleNumber) {
    if (busy || uploading.current) return;
    const file = typeof selection === "number" ? null : selection;
    if (file && !/\.h(?:5|df5)$/i.test(file.name)) {
      setError("Acconeer A121의 .h5 또는 .hdf5 파일을 선택해 주세요.");
      return;
    }
    if (file && file.size > 32 * 1024 * 1024) {
      setError("파일 크기는 32 MiB 이하여야 해요.");
      return;
    }
    uploading.current = true;
    setOpeningName(
      typeof selection === "number" ? `샘플 #${selection}` : selection.name,
    );
    setError("");
    try {
      await requirePlaybackServer();
      const id = crypto.randomUUID();
      setJob(id);
      setStage("reading");
      const next = await openRecording(id, selection);
      if (next.id === record?.id && ready && !error) return;

      const entry = { key: id, record: next };
      if (record && ready) {
        setPending(entry);
      } else {
        setReady(false);
        setActive(entry);
        discard(record, next.id);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "기록을 열 수 없어요.");
    } finally {
      uploading.current = false;
      setJob(null);
      setOpeningName(null);
    }
  }

  const progress = busy && (
    <div className="progress-bar" role="status">
      <span className="status-dot" aria-hidden="true" />
      <strong>{job ? `${stageNames[stage]} 중` : "재생 준비 중"}</strong>
      {recordName && (
        <span className="record-name" title={recordName}>
          {recordName}
        </span>
      )}
    </div>
  );
  const errorMessage = error && !busy && (
    <p className="error" role="alert">
      {error}
    </p>
  );

  return (
    <div className="site-layout">
      <main className="project-page">
        <input
          type="file"
          accept=".h5,.hdf5"
          ref={input}
          hidden
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void load(file);
          }}
        />
        <section className="viewer-region" aria-labelledby="title">
          <div className="wrap hero viewer-content">
            <header className="hero-heading">
              <h1 id="title">A121 Vitals</h1>
              {active && (
                <button
                  className="button primary choose-file"
                  disabled={busy}
                  onClick={returnToGuide}
                >
                  다른 파일 선택하기
                </button>
              )}
            </header>
            <div className="showcase">
              {active ? (
                <>
                  {progress}
                  {errorMessage}
                  {[active, pending].map((entry) => {
                    if (!entry) return null;
                    const preparing = entry === pending;
                    return (
                      <div
                        key={entry.key}
                        className={preparing ? "pending-playback" : undefined}
                        inert={preparing}
                      >
                        <PlaybackBoundary
                          onFailure={preparing ? pendingFailed : playbackFailed}
                        >
                          <Playback
                            record={entry.record}
                            onReady={preparing ? activatePending : markReady}
                            onError={preparing ? pendingError : viewerError}
                          />
                        </PlaybackBoundary>
                      </div>
                    );
                  })}
                </>
              ) : (
                <MeasurementGuide busy={busy} onOpenSample={load}>
                  <section
                    aria-label="파일 업로드"
                    className={dragging ? "drop-zone is-dragging" : "drop-zone"}
                    onDragOver={(event) => {
                      event.preventDefault();
                      const acceptsDrop =
                        !busy &&
                        (event.dataTransfer.types.includes("Files") ||
                          event.dataTransfer.types.includes(SAMPLE_DRAG_TYPE));
                      event.dataTransfer.dropEffect = acceptsDrop
                        ? "copy"
                        : "none";
                      setDragging(acceptsDrop);
                    }}
                    onDragLeave={(event) => {
                      if (
                        !(event.relatedTarget instanceof Node) ||
                        !event.currentTarget.contains(event.relatedTarget)
                      )
                        setDragging(false);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragging(false);
                      const sampleId =
                        event.dataTransfer.getData(SAMPLE_DRAG_TYPE);
                      const sample = SAMPLES.find(
                        ({ id }) => String(id) === sampleId,
                      );
                      if (sample) void load(sample.id);
                      else if (event.dataTransfer.files[0])
                        void load(event.dataTransfer.files[0]);
                    }}
                  >
                    <div className="source-icon">
                      <Icon type="upload" />
                    </div>
                    <div className="drop-content">
                      <p
                        className="drop-prompt"
                        id="drop-prompt"
                        lang={dragging ? undefined : "en"}
                      >
                        {dragging
                          ? "여기에 놓으면 기록이 열려요"
                          : "Data file Drag & Drop"}
                      </p>
                      {progress || (
                        <span className="hint">.h5 · .hdf5 · 최대 32 MiB</span>
                      )}
                    </div>
                    <button
                      className="button primary choose-file"
                      aria-describedby="drop-prompt"
                      disabled={busy}
                      onClick={chooseFile}
                    >
                      파일 선택
                    </button>
                    {errorMessage}
                  </section>
                </MeasurementGuide>
              )}
            </div>
          </div>
        </section>
        <ProjectDescription />
      </main>

      <footer className="footer-region">
        <div className="wrap site-footer">
          <span>A121 Vitals</span>
          <div className="footer-links">
            <a href={SOURCE} target="_blank" rel="noopener">
              GitHub
            </a>
            <a href={LICENSE_DOWNLOAD} download="a121-vitals-LICENSE.txt">
              프로젝트 라이선스 (MIT)
            </a>
            {import.meta.env.PROD && (
              <a
                href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.md`}
                target="_blank"
                rel="noopener"
              >
                제3자 라이선스
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
