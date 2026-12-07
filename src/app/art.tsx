const mark = "M0 5 12 0v23L0 28z M15 4 27 0v23l-12 5z M30 5l9-3v23l-9 3z";
export function Logo() {
  return (
    <svg width="34" height="30" viewBox="0 0 40 30" aria-hidden>
      <path fill="#79243b" d={mark} />
    </svg>
  );
}
export function Art({ stage }: { stage: number }) {
  return (
    <svg className={"art phase" + stage} viewBox="0 0 650 565" aria-hidden>
      <defs>
        {[
          ["paper", "#fffef8", "#e6dccc"],
          ["wine", "#b4515d", "#48051e"],
          ["edge", "#dbb897", "#87725c"],
        ].map(([id, a, b]) => (
          <linearGradient key={id} id={id} x2="0.85" y2="1">
            <stop stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <filter id="shade" x="-80%" y="-80%" width="260%" height="300%">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <filter id="grain">
          <feTurbulence baseFrequency=".72" numOctaves="3" seed="5" />
        </filter>
        <g id="sheet">
          <rect
            width="302"
            height="374"
            rx="5"
            fill="url(#paper)"
            stroke="#c5b8a6"
          />
        </g>
      </defs>
      <ellipse
        cx="372"
        cy="484"
        rx="196"
        ry="32"
        fill="#543324"
        opacity=".23"
        filter="url(#shade)"
      />
      <g fill="none" stroke="#ac9984" opacity=".6" strokeDasharray="2 6">
        <ellipse
          cx="335"
          cy="287"
          rx="308"
          ry="133"
          transform="rotate(-28 335 287)"
        />
        <path d="M85 125 560 453M364 18v510" />
      </g>
      {[
        [96, 124],
        [564, 449],
        [364, 28],
        [602, 172],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          d="M-6 0H6M0 -6V6"
          stroke="#97694b"
        />
      ))}
      {Array.from({ length: 18 }, (_, i) => {
        const x = 38 + ((i * 71) % 159),
          y = 65 + ((i * 97) % 387),
          w = 14 + (i % 5) * 14,
          h = w * 0.69;
        return (
          <g
            key={i}
            className="fragment"
            style={{
              transform:
                stage === 2
                  ? "translate(330px,280px) scale(.1)"
                  : `translate(${x + (stage === 0 ? 0 : 14)}px,${y}px) rotate(${((i * 79) % 120) - 65}deg) skewY(-14deg)`,
            }}
          >
            <rect
              width={w}
              height={h}
              y="9"
              fill="#624731"
              opacity=".26"
              filter="url(#shade)"
            />
            <rect
              width={w}
              height={h}
              fill={
                i % 4 === 0
                  ? "url(#wine)"
                  : i % 7 === 0
                    ? "#bf8760"
                    : "url(#paper)"
              }
              stroke="#b3a38c"
              strokeWidth=".45"
            />
            {i % 4 !== 0 &&
              [0.25, 0.42, 0.59].map((k) => (
                <path
                  key={k}
                  d={`M${w * 0.14} ${h * k}h${w * (k === 0.59 ? 0.35 : 0.68)}`}
                  stroke="#968775"
                  opacity=".65"
                />
              ))}
          </g>
        );
      })}
      {[0, 1, 2, 3, 4].map((i) => (
        <g
          className="leaf"
          key={i}
          style={{
            transform: `translate(${stage === 0 ? 305 - i * 24 : 315 + i * 5}px,${202 - i * [28, 37, 7][stage]}px) rotate(${stage === 0 ? i * 8 - 16 : 0}deg) matrix(.86,.34,-.49,.64,0,0)`,
          }}
        >
          <rect
            width="302"
            height="374"
            y="24"
            rx="8"
            fill="#36131a"
            opacity=".34"
            filter="url(#shade)"
          />
          {Array.from({ length: i === 0 ? 10 : 4 }, (_, j) => (
            <rect
              key={j}
              width="302"
              height="374"
              y={(i === 0 ? 10 : 4) - j}
              rx="5"
              fill={
                i === 0
                  ? j % 2
                    ? "#531025"
                    : "#83213a"
                  : j % 2
                    ? "#baaa93"
                    : "#eee4d3"
              }
            />
          ))}
          {i === 0 || i === 2 ? (
            <rect width="302" height="374" rx="5" fill="url(#wine)" />
          ) : (
            <use href="#sheet" />
          )}
          {i === 4 && (
            <g fill="#4a3631">
              <path
                d={mark}
                transform="translate(30 29) scale(.68)"
                fill="#79243b"
              />
              <text x="229" y="44" fontSize="9" letterSpacing="2">
                BR / 01
              </text>
              <text x="29" y="102" fontFamily="Georgia" fontSize="39">
                Project brief
              </text>
              <path d="M30 120H270" stroke="#a99379" />
              {["OBJECTIVE", "REQUIREMENTS", "DELIVERABLES"].map((t, j) => (
                <g key={t} transform={`translate(31 ${155 + 71 * j})`}>
                  <text
                    fontSize="11"
                    fontWeight="bold"
                    letterSpacing="2"
                    fill="#80213d"
                  >
                    {t}
                  </text>
                  {[0, 1, 2].map((k) => (
                    <g key={k} transform={`translate(0 ${17 + k * 13})`}>
                      {j > 0 && (
                        <path
                          d="m0 0 3 3 6-7"
                          fill="none"
                          stroke="#862640"
                          strokeWidth="2"
                        />
                      )}
                      <rect
                        x={j ? 17 : 0}
                        width={[205, 225, 142][k] - j * 9}
                        height="3"
                        fill="#b8ad9e"
                      />
                    </g>
                  ))}
                </g>
              ))}
              <rect
                width="302"
                height="374"
                filter="url(#grain)"
                opacity=".065"
              />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}
