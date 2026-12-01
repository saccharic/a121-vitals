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
  {
    citation:
      "Acconeer AB, “A121 Pulsed Coherent Radar (PCR),” Datasheet, ver. 1.8, Feb. 2025",
    href: "https://developer.acconeer.com/download/a121-datasheet/",
  },
  {
    citation:
      "Acconeer AB, “Measurement range,” Acconeer Docs. Accessed: Nov. 30, 2026",
    href: "https://docs.acconeer.com/en/latest/radar_data_and_control/a121/measurement_range.html",
  },
];

export default function ProjectDescriptionContent() {
  return (
    <article aria-label="프로젝트 설명">
      <section aria-labelledby="observation-title">
        <h2 id="observation-title">비접촉 방식의 심박수 측정</h2>
        <div className="story-row observation-story">
          <div className="story-copy">
            <p>
              사람의 심장은 한 번 뛸 때마다, 흉부 표면에 움직임을 만들어 냅니다.
              이러한 움직임을 레이더를 활용해 비접촉 방식으로 포착할 수 있는데,
              포착한 신호를 바탕으로 심박수를 측정할 수 있습니다.
              <br />
              Acconeer사가 기본적으로 제공하는 exptool에는 A121 레이더로 얻은
              데이터로부터 심박수 성분을 추정하는 기능이 포함되어 있지 않습니다.
              따라서 이 오픈소스 프로젝트는 Acconeer사의 A121 레이더로부터 얻은
              데이터에서 심박수 성분을 추정하여 제공하는 것을 목표로 합니다.
            </p>
          </div>
          <SignalPreview />
        </div>
      </section>

      <section
        className="story-row hardware-story"
        aria-labelledby="hardware-title"
      >
        <div className="story-copy">
          <h2 id="hardware-title">Acconeer XE125 A121</h2>
          <p>
            이 프로젝트에서 다루는 XE125 평가 보드에는 XM125 모듈이 장착되어
            있습니다. XM125 모듈은 60 GHz 대역의 펄스 코히런트 레이더 센서인
            A121을 사용합니다.
          </p>
          <p>
            Acconeer A121은 60 GHz 대역의 전자기파를 이용하여 물체까지의 거리와
            미세한 움직임을 측정할 수 있는 초소형 레이더(Radar) 센서입니다.
            물체에서 반사되어 돌아오는 전자기파의 진폭(Amplitude)과
            위상(Phase)을 측정하여 물체의 존재 여부를 파악하고, 호흡과 심박으로
            발생하는 아주 미세한 움직임까지 포착할 수 있습니다.
          </p>
          <table
            className="hardware-specs"
            lang="en"
            aria-label="A121 specifications"
          >
            <thead>
              <tr>
                <th scope="col">Parameter</th>
                <th scope="col">Specification</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Operating frequency range</th>
                <td>57–64 GHz</td>
              </tr>
              <tr>
                <th scope="row">Carrier wavelength</th>
                <td>Approx. 5 mm at 60.5 GHz</td>
              </tr>
              <tr>
                <th scope="row">Minimum range sampling interval</th>
                <td>Approx. 2.5 mm</td>
              </tr>
              <tr>
                <th scope="row">Sensor dimensions</th>
                <td>5.5 × 5.2 × 0.88 mm</td>
              </tr>
              <tr>
                <th scope="row">Output format</th>
                <td>Sparse IQ</td>
              </tr>
            </tbody>
          </table>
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
                레이더에서 송신된 전자기파가 흉부 표면에 닿은 뒤 반사되어 다시
                레이더로 돌아갑니다. 흉부 표면이 레이더로부터 0.3mm 멀어졌다고
                가정하면, 왕복 총 0.6mm의 차이가 발생합니다.
              </p>
            </div>
          </div>
          <div className="story-row">
            <PhaseChangeFigure />
            <div className="story-copy">
              <p>
                A121에서는 이 정도의 거리 변화만으로도 반사된 전자기파의 위상이
                약 44도 정도 바뀝니다. 따라서 A121로 같은 거리 지점, 즉 흉부가
                위치한 지점을 계속해서 측정하면, 위상의 변화를 감지하여 심장의
                박동으로부터 만들어지는 흉부 표면의 미세한 움직임을 포착할 수
                있습니다.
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
            A121는 사전 설정된 범위 안에서 일정 간격으로 거리 지점을 지정하고,
            각 거리 지점에서의 반사 신호를 저장합니다. 한 번 신호를 송신하고,
            수신하여 얻은 거리 지점별 측정값의 모음을 스윕(Sweep)이라고 합니다.
            이 스윕의 모음이 다시 하나의 프레임(Frame)이 됩니다. 위 그림의
            프레임에는 40개 거리 지점을 측정한 스윕이 32개 들어있음을 확인할 수
            있습니다.
          </p>
          <p>
            각 거리에서 얻은 반사 신호는 I와 Q라는 두 값으로 나누어 저장합니다.
            거리 지점 별 I, Q 정수쌍을 바탕으로 해당 지점에서의 진폭과 위상을
            계산할 수 있습니다. 그리고 이를 하나의 그래프로 모으면, 어느
            거리에서 위상의 변화 정도가 컸는지, 안정되었는지 확인할 수 있습니다.
          </p>
        </div>
      </section>

      <section aria-labelledby="method-title">
        <h2 id="method-title">심박 추정 방법</h2>
        <div className="story-row method-story">
          <div className="story-copy">
            <p>
              한 프레임 안에서 같은 거리 지점을 측정한 스윕들의 I 값과 Q 값을
              각각 평균하면, 거리 지점마다 하나의 진폭과 위상을 구할 수
              있습니다. 각 프레임에서 이 과정을 반복한 뒤, 거리 지점별로 진폭의
              중앙값을 구합니다. 이 값이 가장 큰 지점을 흉부의 위치로
              추정합니다.
            </p>
            <p>
              심박수 후보 A는 흉부 위치에서 얻은 반사 신호의 위상을 이용합니다.
              흉부 표면은 숨을 쉴 때도 움직이기 때문에, 위상에는 호흡과 심박에
              따른 변화가 함께 나타납니다. 이 중 호흡에 따른 느린 변화를 줄이고,
              심박에 해당하는 속도로 반복되는 변화를 남깁니다.
            </p>
            <p>
              심박수 후보 B는 반사 신호의 진폭을 이용합니다. 진폭이 빠르게
              오르내리는 파형을 보면, 그 떨림의 크기도 시간에 따라 달라집니다.
              이 크기 변화를 따라 그린 곡선을 포락선(Envelope)이라고 합니다.
              흉부와 그 양옆 지점에서 구한 포락선을 평균하여, 떨림이 강해졌다
              약해지는 주기를 살펴봅니다.
            </p>
            <p>
              위상과 포락선을 같은 시간 구간에서 최대 10초씩 살펴봅니다. 분당
              48~150회 범위에서 각 파형의 가장 뚜렷한 주기를 찾고, 이를 분당
              박동 수로 환산한 값을 각각 후보 A와 B로 정하여, 두 후보의 차이가 6
              bpm 이내이면 평균을 심박수로 표시합니다. 차이가 더 크거나 어느 한
              후보라도 구할 수 없으면 해당 시점의 심박수 추정을 보류합니다.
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
            A121로 측정한 심박수에 대한 추정값을 확인하기 위해, 데이터 수집 시,
            측정 데이터와 Apple Watch의 심전도(ECG)를 함께 기록하였습니다.
            측정은 숨을 참은 상태와 자연스럽게 호흡하는 상태에서 진행하였습니다.
          </p>
          <p>
            위 그래프에서 점 하나는 같은 10초 구간에서 얻은 레이더와 심전도의
            심박수 한 쌍을 나타냅니다. 점이 대각선에 가까울수록 두 값이 잘
            일치합니다. 호흡을 참았을 때는 모든 구간에서 심박수가 추정되었고,
            심전도와의 평균 절대 오차 또한 0.41 bpm으로 크지 않았습니다.
            자연스럽게 호흡한 경우에는 6개 구간 중 4개에서 심박수가
            추정되었습니다. 호흡에 따른 위상 변화가 심박수 추정에 영향을 주었을
            가능성이 있습니다. 추정이 가능했던 구간의 평균 절대 오차는 1.30
            bpm으로 호흡을 참았을 때보다 더 컸습니다.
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
