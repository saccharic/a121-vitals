import { CandidateFigure, EcgComparisonFigure } from "./HeartRateFigures";
import {
  PhaseChangeFigure,
  RadarSetupFigure,
  RoundTripFigure,
} from "./RadarFigures";
import SignalPreview from "./SignalPreview";
import SparseIqFigure from "./SparseIqFigure";

const REFERENCES = [
  {
    citation: (
      <>
        T. Zhang, J. Sarrazin, G. Valerio, and D. Istrate, “Estimation of human
        body vital signs based on 60 GHz Doppler radar using a bound-constrained
        optimization algorithm,” <i>Sensors</i>, vol. 18, no. 7, Jul. 2018, Art.
        no. 2254
      </>
    ),
    doi: "10.3390/s18072254",
  },
  {
    citation:
      "M. Al Nasser and L. Gromert, “Heart rate measurement using a 60 GHz pulsed coherent radar sensor,” M.S. thesis, Div. Biomed. Eng., Lund Univ., Lund, Sweden, 2022",
    href: "https://lup.lub.lu.se/student-papers/search/publication/9094792",
  },
  {
    citation: (
      <>
        P. Wang <i>et al.</i>, “Method for distinguishing humans and animals in
        vital signs monitoring using IR-UWB radar,”{" "}
        <i>Int. J. Environ. Res. Public Health</i>, vol. 16, no. 22, Nov. 2019,
        Art. no. 4462
      </>
    ),
    doi: "10.3390/ijerph16224462",
  },
  {
    citation:
      "Acconeer AB, “Overview,” Pulsed Coherent Radar, Acconeer Docs. Accessed: Nov. 29, 2026",
    href: "https://docs.acconeer.com/en/latest/pcr_tech/overview.html",
  },
  {
    citation:
      "Acconeer AB, “Interpreting radar data,” Acconeer Docs. Accessed: Nov. 29, 2026",
    href: "https://docs.acconeer.com/en/latest/radar_data_and_control/a121/interpreting_radar_data.html",
  },
  {
    citation: (
      <>
        B. Szmola, L. Hornig, K. I. Wolf, A. Radeloff, K. Witt, and B.
        Kollmeier, “Feasibility of radar vital sign monitoring using multiple
        range bin selection,” <i>Sensors</i>, vol. 25, no. 8, Apr. 2025, Art.
        no. 2596
      </>
    ),
    doi: "10.3390/s25082596",
  },
  {
    citation: (
      <>
        J. Pan and W. J. Tompkins, “A real-time QRS detection algorithm,”{" "}
        <i>IEEE Trans. Biomed. Eng.</i>, vol. BME-32, no. 3, pp. 230–236, Mar.
        1985
      </>
    ),
    doi: "10.1109/TBME.1985.325532",
  },
  {
    citation: (
      <>
        K. Shi <i>et al.</i>, “A dataset of radar-recorded heart sounds and
        vital signs including synchronised reference sensor signals,”{" "}
        <i>Sci. Data</i>, vol. 7, no. 1, Feb. 2020, Art. no. 50
      </>
    ),
    doi: "10.1038/s41597-020-0390-1",
  },
];

export default function ProjectDescriptionContent() {
  return (
    <article aria-label="프로젝트 설명">
      <section
        className="story-row observation-story"
        aria-labelledby="observation-title"
      >
        <div className="story-copy">
          <h2 id="observation-title">비접촉 방식의 심박수 측정</h2>
          <p>
            심장이 뛸 때마다 흉부 표면이 미세하게 움직입니다. 레이더로 이
            움직임을 감지해 심박수를 추정합니다.
          </p>
        </div>
        <SignalPreview />
      </section>

      <section
        className="story-row hardware-story"
        aria-labelledby="hardware-title"
      >
        <div className="story-copy">
          <h2 id="hardware-title">Acconeer XM125 A121</h2>
          <p>
            측정에 사용한 XE125 평가 보드에는 XM125 모듈이 장착되어 있습니다.
            XM125는 60 GHz 대역의 펄스 코히런트 레이더 센서인 A121을 사용합니다.
          </p>
        </div>
        <RadarSetupFigure />
      </section>

      <section aria-labelledby="principle-title">
        <h2 id="principle-title">흉부 변위에 따른 반사 신호의 위상 변화</h2>
        <div className="principle-rows">
          <div className="story-row">
            <RoundTripFigure />
            <div className="story-copy">
              <p>
                레이더 신호가 흉부 표면에서 반사되어 돌아옵니다. 흉부가
                레이더에서 0.3 mm 멀어지면 신호의 왕복 경로는 0.6 mm 길어집니다.
              </p>
            </div>
          </div>
          <div className="story-row">
            <PhaseChangeFigure />
            <div className="story-copy">
              <p>
                A121에서는 이 거리 변화가 반사 신호의 위상을 약 44도 바꿉니다.
                흉부가 있는 거리의 위상을 연속해서 읽으면 미세한 움직임을 추적할
                수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="sparse-title">
        <h2 id="sparse-title">Sparse IQ의 구조</h2>
        <SparseIqFigure />
        <div className="story-copy figure-copy paired-copy">
          <p>
            한 스윕은 여러 거리 지점에서 얻은 반사 신호를 담습니다. 스윕을
            모으면 한 프레임이 됩니다. 위 그림은 40개 거리 지점을 측정한 스윕
            32개로 구성된 프레임입니다.
          </p>
          <p>
            각 거리의 반사 신호는 두 정수 I와 Q로 저장됩니다. 이 값으로 반사
            신호의 진폭과 위상을 계산합니다.
          </p>
        </div>
      </section>

      <section aria-labelledby="method-title">
        <h2 id="method-title">심박 추정 방법</h2>
        <div className="story-row method-story">
          <div className="story-copy">
            <p>
              프레임마다 같은 거리에서 얻은 I와 Q를 각각 평균한 뒤 진폭과 위상을
              구합니다. 전체 기록에서 진폭의 중앙값이 가장 큰 거리 지점을 흉부
              위치로 추정합니다.
            </p>
            <p>
              심박수 후보 A는 흉부 위치에서 얻은 반사 신호의 위상을 이용합니다.
              흉부 표면은 숨을 쉴 때도 움직이기 때문에, 위상에는 호흡과 심박에
              따른 변화가 함께 나타납니다. 이 중 호흡에 따른 느린 변화를 줄이고,
              심박에 해당하는 속도로 반복되는 변화를 남깁니다.
            </p>
            <p>
              심박수 후보 B는 반사 신호 진폭의 빠른 변화(4~16 Hz)를 이용합니다.
              이 떨림의 크기가 시간에 따라 달라지는 모양을 포락선이라고 합니다.
              흉부와 주변 거리 지점의 포락선을 구해 크기를 정규화한 뒤
              평균합니다.
            </p>
            <p>
              재생 중에는 각 시점을 중심으로 최대 10초 구간을 분석합니다. 위상과
              포락선에서 분당 48~150회 범위의 가장 뚜렷한 주기를 찾아 각각 후보
              A와 B로 삼습니다. 두 후보의 차이가 6 bpm 이내면 평균을 표시하고,
              차이가 더 크거나 후보가 하나라도 없으면 추정값을 표시하지
              않습니다.
            </p>
          </div>
          <CandidateFigure />
        </div>
      </section>

      <section aria-labelledby="comparison-title">
        <h2 id="comparison-title">ECG와의 비교</h2>
        <EcgComparisonFigure />
        <div className="story-copy figure-copy paired-copy">
          <p>
            숨을 참을 때와 자연스럽게 호흡할 때의 레이더 신호를 Apple Watch
            심전도(ECG)와 동시에 기록했습니다.
          </p>
          <p>
            그래프의 각 점은 같은 10초 구간에서 얻은 레이더 추정값과 ECG
            기준값을 나타냅니다. 숨을 참았을 때는 6개 구간 모두에서 추정값이
            나왔고, 평균 절대 오차는 0.41 bpm이었습니다. 자연스럽게 호흡했을
            때는 6개 중 4개에서 추정값이 나왔고, 이 구간의 평균 절대 오차는 1.30
            bpm이었습니다.
          </p>
        </div>
      </section>

      <section aria-labelledby="references-title">
        <h2 id="references-title">참고문헌</h2>
        <ol className="reference-list">
          {REFERENCES.map(({ citation, doi, href }) => (
            <li key={doi ?? href} lang="en">
              {citation}
              {doi ? ", doi: " : ". [Online]. Available: "}
              <a
                href={doi ? `https://doi.org/${doi}` : href}
                target="_blank"
                rel="noopener"
              >
                {doi ?? href}
              </a>
              {doi && "."}
            </li>
          ))}
          <li>
            RADAI, “WaveHome — 4D 이미징 레이더 센서 기반 제스처 인식 스마트홈,”
            서강대학교 SW중심대학사업단, 2026학년도 1학기 캡스톤디자인 프로젝트
            위키 및 경진대회 포스터, 2026.{" "}
            <a
              href="https://dacon.io/competitions/official/236693/codeshare/14027"
              target="_blank"
              rel="noopener"
            >
              프로젝트 소개 페이지
            </a>
          </li>
        </ol>
      </section>
    </article>
  );
}
