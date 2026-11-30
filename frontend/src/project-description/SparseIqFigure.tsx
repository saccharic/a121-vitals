export default function SparseIqFigure() {
  return (
    <figure className="plate" lang="en">
      <div className="sheets plate-paper sparse">
        <div className="sheet">
          <h3 className="panel-title">Frames and sweeps</h3>
          <svg
            className="drawing"
            viewBox="0 0 330 215"
            role="img"
            aria-label="Grid of 32 sweeps and 40 range bins in a frame, with the 0.36 m bin highlighted in the first sweep."
          >
            <rect
              x="65"
              y="40"
              width="225"
              height="111"
              fill="#d9e0e8"
              stroke="#697181"
            />
            <rect
              x="57"
              y="48"
              width="225"
              height="111"
              fill="#e7ebf1"
              stroke="#697181"
            />
            <rect
              x="49"
              y="56"
              width="225"
              height="111"
              fill="#fcfcfd"
              stroke="#697181"
            />
            <path
              className="grid"
              fill="none"
              d="M49 56L49 167M54.6 56L54.6 167M60.3 56L60.3 167M65.9 56L65.9 167M71.5 56L71.5 167M77.1 56L77.1 167M82.8 56L82.8 167M88.4 56L88.4 167M94 56L94 167M99.6 56L99.6 167M105.3 56L105.3 167M110.9 56L110.9 167M116.5 56L116.5 167M122.1 56L122.1 167M127.8 56L127.8 167M133.4 56L133.4 167M139 56L139 167M144.6 56L144.6 167M150.3 56L150.3 167M155.9 56L155.9 167M161.5 56L161.5 167M167.1 56L167.1 167M172.8 56L172.8 167M178.4 56L178.4 167M184 56L184 167M189.6 56L189.6 167M195.3 56L195.3 167M200.9 56L200.9 167M206.5 56L206.5 167M212.1 56L212.1 167M217.8 56L217.8 167M223.4 56L223.4 167M229 56L229 167M234.6 56L234.6 167M240.3 56L240.3 167M245.9 56L245.9 167M251.5 56L251.5 167M257.1 56L257.1 167M262.8 56L262.8 167M268.4 56L268.4 167M274 56L274 167M49 56L274 56M49 59.5L274 59.5M49 62.9L274 62.9M49 66.4L274 66.4M49 69.9L274 69.9M49 73.3L274 73.3M49 76.8L274 76.8M49 80.3L274 80.3M49 83.8L274 83.8M49 87.2L274 87.2M49 90.7L274 90.7M49 94.2L274 94.2M49 97.6L274 97.6M49 101.1L274 101.1M49 104.6L274 104.6M49 108L274 108M49 111.5L274 111.5M49 115L274 115M49 118.4L274 118.4M49 121.9L274 121.9M49 125.4L274 125.4M49 128.8L274 128.8M49 132.3L274 132.3M49 135.8L274 135.8M49 139.3L274 139.3M49 142.7L274 142.7M49 146.2L274 146.2M49 149.7L274 149.7M49 153.1L274 153.1M49 156.6L274 156.6M49 160.1L274 160.1M49 163.5L274 163.5M49 167L274 167"
            />
            <rect
              x="49"
              y="56"
              width="225"
              height="3.5"
              fill="#b5cbe4"
              stroke="#7195be"
            />
            <rect
              x="94"
              y="56"
              width="5.6"
              height="3.5"
              fill="#28598f"
              stroke="#28598f"
            />
            <path d="M96.8 57.7V23H128" className="measure" />
            <text
              x="134"
              y="27"
              className="label accent-text em"
              textAnchor="start"
            >
              0.36 m
            </text>
            <path d="M274 57.7H306V78" className="measure" />
            <text x="311" y="92" className="note accent-text" textAnchor="end">
              Sweep 1
            </text>
            <text x="289" y="28" className="note" textAnchor="end">
              Frame 668
            </text>
            <path d="M49 178v7h225v-7M44 56h-8v111h8" className="rule" />
            <text x="161.5" y="204" className="label" textAnchor="middle">
              40 range bins
            </text>
            <text
              x="21"
              y="112"
              className="label"
              textAnchor="middle"
              transform="rotate(-90 21 112)"
            >
              32 sweeps
            </text>
          </svg>
        </div>
        <div className="sheet">
          <h3 className="panel-title">I/Q at one range bin</h3>
          <svg
            className="drawing"
            viewBox="0 0 330 215"
            role="img"
            aria-label="Magnitude and phase of the vector with I = 4,177 and Q = 3,949."
          >
            <defs>
              <marker
                id="project-iq-tip"
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0 0 7 3.5 0 7Z" fill="#28598f" />
              </marker>
            </defs>
            <path
              d="M31 176H304M56 27V196M299 173l5 3-5 3M53 32l3-5 3 5"
              className="rule"
            />
            <g
              role="img"
              aria-label="In-phase component I"
              transform="translate(306.99 181.34)"
            >
              <path
                fill="#20242b"
                d="M6.15 -10.56L6.15 -10.3Q5.47 -10.22 5.25 -10.02Q5.04 -9.81 4.83 -9.07L2.91 -2.21Q2.67 -1.36 2.67 -0.99Q2.67 -0.67 2.87 -0.56Q3.07 -0.45 3.77 -0.37L3.77 -0.11L-0.13 -0.11L-0.13 -0.37Q0.55 -0.5 0.79 -0.7Q1.04 -0.91 1.22 -1.57L3.14 -8.62Q3.35 -9.36 3.35 -9.62Q3.35 -9.94 3.09 -10.11Q2.83 -10.27 2.19 -10.3L2.19 -10.56L6.15 -10.56Z"
              />
            </g>
            <g
              role="img"
              aria-label="Quadrature component Q"
              transform="translate(63.94 31.94)"
            >
              <path
                fill="#20242b"
                d="M1.1 2.64L0.95 2.38Q1.87 1.73 2.28 1.41Q2.69 1.09 3.77 0.13Q2.42 -0.14 1.69 -1.13Q0.96 -2.11 0.96 -3.67Q0.96 -5.15 1.7 -6.62Q2.43 -8.1 3.73 -9.22Q5.5 -10.72 7.58 -10.72Q9.2 -10.72 10.19 -9.65Q11.19 -8.58 11.19 -6.93Q11.19 -5.06 10.05 -3.26Q8.91 -1.46 7.09 -0.5Q6 0.1 4.46 0.19L3.6 1.1L4 1.1Q4.56 1.1 5.97 1.42Q7.34 1.76 7.75 1.76Q8.61 1.76 9.18 1.5Q9.76 1.23 10.43 0.53L10.69 0.7Q10.3 1.25 9.86 1.65Q8.53 2.85 6.8 2.85Q5.75 2.85 4.43 2.43Q3.55 2.14 2.94 2.14Q2 2.14 1.1 2.64ZM9.51 -7.75Q9.51 -8.88 8.95 -9.54Q8.4 -10.19 7.44 -10.19Q5.68 -10.19 4.33 -8.19Q3.62 -7.12 3.13 -5.64Q2.64 -4.16 2.64 -2.99Q2.64 -1.79 3.18 -1.06Q3.73 -0.34 4.62 -0.34Q6.45 -0.34 7.79 -2.32Q8.53 -3.44 9.02 -4.98Q9.51 -6.51 9.51 -7.75Z"
              />
            </g>
            <path d="M56 61.6H177V176" className="rule dash" />
            <path
              d="M56 176L177 61.6"
              className="measure"
              style={{ strokeWidth: 2 }}
              markerEnd="url(#project-iq-tip)"
            />
            <circle cx="177" cy="61.6" r="3" fill="#28598f" stroke="#28598f" />
            <circle cx="56" cy="176" r="2" fill="#697181" stroke="#697181" />
            <text x="47" y="190" className="note" textAnchor="end">
              0
            </text>
            <text x="51" y="65.6" className="note" textAnchor="end">
              3,949
            </text>
            <text x="177" y="198" className="note" textAnchor="middle">
              4,177
            </text>
            <path d="M90 176A34 34 0 0 0 80.7 152.6" className="measure" />
            <path d="M89 165L104 157H114" className="measure" />
            <text x="119" y="161" className="note accent-text">
              Phase <tspan className="figure-symbol">φ</tspan>
            </text>
            <path d="M181 58L196 42H205" className="measure" />
            <text x="211" y="39" className="note accent-text">
              Magnitude |<tspan className="figure-symbol">z</tspan>|
            </text>
            <text x="211" y="55" className="note" textAnchor="start">
              5,748
            </text>
          </svg>
        </div>
        <div className="sheet">
          <h3 className="panel-title">Magnitude across a sweep</h3>
          <svg
            className="drawing"
            viewBox="0 0 330 215"
            role="img"
            aria-label="Magnitude calculated from the I/Q values at each range bin in the selected sweep."
          >
            <line x1="44" y1="176" x2="312" y2="176" className="grid" />
            <text x="37" y="179.5" className="tick" textAnchor="end">
              0
            </text>
            <line x1="44" y1="130.2" x2="312" y2="130.2" className="grid" />
            <text x="37" y="133.7" className="tick" textAnchor="end">
              2,000
            </text>
            <line x1="44" y1="84.3" x2="312" y2="84.3" className="grid" />
            <text x="37" y="87.8" className="tick" textAnchor="end">
              4,000
            </text>
            <line x1="44" y1="38.5" x2="312" y2="38.5" className="grid" />
            <text x="37" y="42" className="tick" textAnchor="end">
              6,000
            </text>
            <line x1="78.3" y1="27" x2="78.3" y2="176" className="grid" />
            <text x="78.3" y="192" className="tick" textAnchor="middle">
              0.3
            </text>
            <line x1="146.9" y1="27" x2="146.9" y2="176" className="grid" />
            <text x="146.9" y="192" className="tick" textAnchor="middle">
              0.5
            </text>
            <line x1="215.6" y1="27" x2="215.6" y2="176" className="grid" />
            <text x="215.6" y="192" className="tick" textAnchor="middle">
              0.7
            </text>
            <line x1="284.2" y1="27" x2="284.2" y2="176" className="grid" />
            <text x="284.2" y="192" className="tick" textAnchor="middle">
              0.9
            </text>
            <line x1="44" y1="27" x2="44" y2="176" className="axis" />
            <line x1="44" y1="176" x2="312" y2="176" className="axis" />
            <text x="44" y="19" className="axis-label" textAnchor="start">
              Magnitude |z|
            </text>
            <text x="178" y="209" className="axis-label" textAnchor="middle">
              Distance (m)
            </text>
            <line x1="99" y1="27" x2="99" y2="176" className="rule dash" />
            <path
              className="trace blue"
              d="M44 171.1 L50.9 169 L57.7 168.7 L64.6 153.3 L71.5 128.5 L78.4 104.7 L85.2 81.5 L92.1 58 L99 44.2 L105.8 43.7 L112.7 63.5 L119.6 90.4 L126.5 114.4 L133.3 134 L140.2 155.7 L147.1 165.7 L154 166.1 L160.8 169.9 L167.7 169.3 L174.6 169.1 L181.4 168.9 L188.3 171.8 L195.2 171.1 L202 169.6 L208.9 172 L215.8 171.1 L222.7 170.7 L229.5 169.7 L236.4 171.6 L243.3 169.9 L250.1 174.5 L257 172.2 L263.9 174.7 L270.8 173.5 L277.6 173.5 L284.5 173.1 L291.4 175.4 L298.3 175.7 L305.1 175.1 L312 172.8"
            />
            <circle cx="99" cy="44.2" r="3.8" fill="#28598f" stroke="#28598f" />
            <path d="M103 44.2l14 -13h12" className="measure" />
            <text
              x="134"
              y="34.2"
              className="label accent-text em"
              textAnchor="start"
            >
              0.36 m
            </text>
          </svg>
        </div>
      </div>
    </figure>
  );
}
