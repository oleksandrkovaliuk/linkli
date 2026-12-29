/* What stands and hangs in the hall. The door is 1000 units high, and the floor is at y = 1000. */

type Sitter = { x: number; y: number; size: number; children?: React.ReactNode }

/** One of the family. The body is 120 by 72 around (0, 0). */
function Portrait({ x, y, size, children }: Sitter) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x="-96" y="-122" width="192" height="236" rx="7" className="nf-iron" />
      <rect x="-85" y="-111" width="170" height="214" rx="2" className="nf-paper" />
      <g className="nf-me">
        <rect x="-60" y="-30" width="120" height="72" rx="32" />
        <path d="M-37 36h15v67h-15zM22 36h15v67H22z" />
      </g>
      {children}
    </g>
  )
}

/** Light from the left, on something round. */
const Round = ({ d, className }: { d: string; className: string }) => (
  <>
    <path d={d} className={className} />
    <path d={d} fill="url(#nf-round)" />
  </>
)

const THORNS = [
  ...[556, 622, 688, 754, 820].flatMap((y) => [
    [468, y],
    [532, y],
  ]),
  ...[526, 590, 656, 722, 788].map((y) => [500, y]),
  [416, 676],
  [416, 716],
  [584, 616],
  [584, 660],
] as [number, number][]

export function HallLeft() {
  return (
    <svg className="nf-side nf-left" viewBox="0 0 700 1040" aria-hidden="true">
      <defs>
        <linearGradient id="nf-round">
          <stop stopColor="#000" stopOpacity=".07" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".24" />
        </linearGradient>
        <radialGradient id="nf-pool">
          <stop stopColor="#000" stopOpacity=".34" />
          <stop offset=".55" stopColor="#000" stopOpacity=".2" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nf-fall" x2="0" y2="1">
          <stop stopColor="#000" stopOpacity=".16" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Grandfather, with a top hat and a monocle. */}
      <Portrait x={250} y={300} size={1.25}>
        <path d="M-34-84h68v54h-68z" className="nf-hat" />
        <path d="M-34-46h68v12h-68z" fill="#b5483a" />
        <rect x="-52" y="-35" width="104" height="10" rx="5" className="nf-hat" />
        <path d="M-28-7h18v14a9 9 0 0 1-18 0z" className="nf-eye" />
        <rect x="11" y="-14" width="18" height="30" rx="9" className="nf-eye" />
        <circle cx="20" cy="1" r="20" fill="none" stroke="#dfae4d" strokeWidth="4" />
        <path d="M39 6q12 20 4 40" fill="none" stroke="#dfae4d" strokeWidth="2.5" />
      </Portrait>
      {/* The baby, with a dummy. */}
      <Portrait x={500} y={210} size={0.78}>
        <path d="M0-30q-4-24 12-27t11 14" fill="none" strokeWidth="6" className="nf-hair" />
        <rect x="-30" y="-14" width="19" height="25" rx="9.5" className="nf-eye" />
        <rect x="11" y="-14" width="19" height="25" rx="9.5" className="nf-eye" />
        <rect x="-18" y="15" width="36" height="17" rx="8.5" fill="#7fb0c4" />
        <circle cy="29" r="10" fill="none" stroke="#e9c46a" strokeWidth="5" />
      </Portrait>
      {/* Not the plant from inside: this one keeps people off. */}
      <ellipse cx="506" cy="1010" rx="130" ry="17" fill="url(#nf-pool)" />
      {/* The pot: a rim you look down into, and a saucer. */}
      <ellipse cx="500" cy="994" rx="96" ry="12" className="nf-rim" />
      <ellipse cx="500" cy="995" rx="88" ry="9.5" className="nf-shade" />
      <Round d="M404 994a96 12 0 0 0 192 0l-6 12a90 10 0 0 1-180 0z" className="nf-pot" />
      <Round d="M420 872h160l-18 122a62 11 0 0 1-124 0z" className="nf-pot" />
      <path d="M421 880a80 13 0 0 0 158 0l-2 14a78 13 0 0 1-154 0z" className="nf-shade" />
      <Round d="M406 846v28a94 15 0 0 0 188 0v-28z" className="nf-rim" />
      <ellipse cx="500" cy="846" rx="94" ry="15" className="nf-lip" />
      <ellipse cx="500" cy="847" rx="82" ry="11" className="nf-soil" />
      <ellipse cx="506" cy="849" rx="70" ry="8" fill="url(#nf-pool)" />
      {['M476 742H442Q418 742 418 716V664', 'M524 694H562Q586 694 586 668V598'].map((d) => (
        <g key={d} fill="none" strokeLinecap="round">
          <path d={d} strokeWidth="46" className="nf-arm nf-back" />
          <path d={d} strokeWidth="32" transform="translate(-4 -3)" className="nf-arm" />
        </g>
      ))}
      <Round
        d="M450 846C438 770 438 630 446 562C452 510 472 486 500 486S548 510 554 562C562 630 562 770 550 846Q526 854 500 854T450 846z"
        className="nf-cactus"
      />
      <path
        d="M478 496C466 560 464 750 473 850M500 488V853M522 496C534 560 536 750 527 850"
        fill="none"
        strokeWidth="3"
        className="nf-rib"
      />
      {THORNS.map(([x, y]) => (
        <path
          key={`${x} ${y}`}
          d={`M${x - 6} ${y}h12M${x - 4} ${y - 5}l8 10M${x + 4} ${y - 5}l-8 10`}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          className="nf-thorn"
        />
      ))}
      <g transform="translate(500 490)">
        {[-70, 70, -36, 36, 0].map((angle) => (
          <path
            key={angle}
            d="M0 0C-15-12-12-32 0-42C12-32 15-12 0 0z"
            transform={`rotate(${angle})`}
            fill={angle ? (Math.abs(angle) > 40 ? '#cf6680' : '#dd7d93') : '#ec9aaa'}
          />
        ))}
        <circle cy="-7" r="7" fill="#f0c25c" />
      </g>
    </svg>
  )
}

/** A spare, standing on its end, seen a little from above. The same paper as the roll that gets thrown. */
const Roll = ({ x, y, flap = 14 }: { x: number; y: number; flap?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-41-70V0a41 9 0 0 0 82 0v-70z" fill="#fcfbf7" />
    <path d={`M${flap}-70V${9 - flap * flap * 0.0025}Q41 7 41 0v-70z`} fill="#ebe8e1" />
    <path
      d={`M${flap}-59V${9 - flap * flap * 0.0025}`}
      stroke="#d3cec3"
      strokeWidth="2"
      strokeDasharray="6 4"
    />
    <ellipse cy="-70" rx="41" ry="11" fill="#ebe7dd" />
    <ellipse cy="-70" rx="28" ry="7.5" fill="none" stroke="#d6d0c2" strokeWidth="1.6" />
    <ellipse cy="-70" rx="16" ry="4.4" fill="#c39a72" />
    <ellipse cy="-69.4" rx="12" ry="3" fill="#7d5d42" />
  </g>
)

export function HallRight() {
  return (
    <svg className="nf-side nf-right" viewBox="0 0 700 1040" aria-hidden="true">
      {/* Hooks, with the things somebody left behind. */}
      <rect x="140" y="292" width="410" height="9" rx="4" className="nf-shade" />
      <rect x="140" y="262" width="410" height="34" rx="8" className="nf-wood" />
      {[203, 312, 470].map((x) => (
        <path
          key={x}
          d={`M${x} 278v30q0 14 14 14`}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          className="nf-hook"
        />
      ))}
      {/* A felt hat. */}
      <path
        d="M150 372c0-52 8-84 32-84 11 0 14 9 21 9s12-10 24-8c21 4 29 34 29 83z"
        fill="#c8663f"
      />
      <path d="M227 289c21 4 29 34 29 83h-30c6-34 6-62-10-78 3-4 7-6 11-5z" fill="#ad5532" />
      <path
        d="M182 288c11 0 14 9 21 9-4 14-6 24-5 36-10-12-20-28-24-44 2-1 5-1 8-1z"
        fill="#b95c37"
      />
      <path d="M150 346q53 19 105 0l2 30q-54 18-108 0z" fill="#5a3327" />
      <path
        d="M106 374c2-17 26-14 44-6q53 21 106 0c18-8 42-11 44 6 1 21-48 33-97 33s-98-12-97-33z"
        fill="#d4734a"
      />
      <path
        d="M106 374c0 20 48 26 97 26s97-6 97-26c1 21-48 33-97 33s-98-12-97-33z"
        fill="#a14d2c"
      />
      {/* A scarf over the hook, one end longer than the other. */}
      <path d="M318 300c20 6 28 34 30 76 1 34-3 62 2 96l-38 6c-4-60 2-120-14-168z" fill="#466780" />
      <path d="M314 474l36-5 2 18-36 6z" fill="#e7dfd0" />
      <path
        d="M296 302c14-10 30-6 34 8 6 40-6 78-3 124 2 34 6 60 2 94-16 7-34 7-50 1 5-42-5-70-4-112 1-46 6-80 21-115z"
        fill="#5f86a4"
      />
      <path
        d="M318 306c4 44-10 88-7 134 2 34 6 58 3 92l15-4c4-34 0-60-2-94-3-46 9-84 3-124-2-6-6-9-12-4z"
        fill="#4e738f"
      />
      <path
        d="M276 446q26 8 52 0l1 17q-26 8-52 0zM280 486q26 8 51 0l-1 17q-25 8-50 0z"
        fill="#f3ecdf"
      />
      <path
        d="M282 531v19M292 533v19M302 534v19M312 533v19M322 531v19M319 495v14M329 493v14M340 491v14"
        stroke="#4e738f"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* A raincoat, hanging by its hood. */}
      <path d="M432 352c-24 8-32 32-36 68l-15 146q16 12 35 5l22-130z" fill="#cf9732" />
      <path d="M508 352c24 8 32 32 36 68l15 146q-16 12-35 5l-22-130z" fill="#bd862a" />
      <path
        d="M381 552l-1 14q16 12 35 5l3-14q-19 6-37-5zM559 552l1 14q-16 12-35 5l-3-14q19 6 37-5z"
        fill="#a87421"
      />
      <path
        d="M434 346q36 22 72 0c18 10 20 34 22 74l12 232q-34 17-70 9-36 8-70-9l12-232c2-40 4-64 22-74z"
        fill="#e3ad42"
      />
      <path
        d="M506 346c18 10 20 34 22 74l12 232q-16 8-33 11c6-74 2-140-7-204-5-38-4-76 6-113z"
        fill="#cf9732"
      />
      <path
        d="M424 470c4 66 2 130-4 190l17 3c1-68-1-134-13-193zM456 560c4 36 4 70 0 102l9-1c3-36 0-70-9-101z"
        fill="#cf9732"
      />
      <path d="M476 364c3 100 3 200 0 298" fill="none" stroke="#b67f27" strokeWidth="4" />
      <path d="M420 548l38 5-2 40-39-4zM497 553l36-5 3 41-38 4z" fill="#c68f2f" />
      <path d="M420 548l38 5-1 11-38-5zM497 553l36-5 1 11-37 5z" fill="#eebd58" />
      {[408, 462, 516, 624].map((y) => (
        <circle key={y} cx="487" cy={y} r="6" fill="#7a5316" />
      ))}
      <path d="M430 352c-2-34 14-48 40-48s42 14 40 48q-40 30-80 0z" fill="#eebd58" />
      <path d="M445 347c-1-20 8-29 25-29s26 9 25 29q-25 17-50 0z" fill="#8f641d" />
      <path d="M445 347c-1-20 8-29 25-29-10 6-14 18-12 35q-7-2-13-6z" fill="#6f4c14" />
      {/* A bench with everything it could possibly need. */}
      <path d="M124 838h452v46H124z" fill="url(#nf-fall)" />
      <ellipse cx="354" cy="1011" rx="282" ry="16" fill="url(#nf-pool)" />
      <path d="M180 836h18v166h-18zM502 836h18v166h-18zM198 926h304v12H198z" className="nf-far" />
      <ellipse cx="166" cy="1019" rx="26" ry="5" fill="url(#nf-pool)" />
      <ellipse cx="538" cy="1019" rx="26" ry="5" fill="url(#nf-pool)" />
      <path d="M144 832h24v186h-24zM530 832h24v186h-24z" className="nf-hat" />
      <path d="M130 792h440l24 22H106z" className="nf-wood nf-top" />
      <path d="M106 814h488v18q0 6-6 6H112q-6 0-6-6z" className="nf-wood" />
      <ellipse cx="290" cy="806" rx="150" ry="10" fill="url(#nf-pool)" />
      <ellipse cx="494" cy="807" rx="74" ry="8" fill="url(#nf-pool)" />
      <Roll x={200} y={798} flap={-16} />
      <Roll x={286} y={798} flap={20} />
      <Roll x={372} y={798} flap={4} />
      <Roll x={244} y={727} flap={12} />
      <Roll x={329} y={727} flap={-10} />
      <Roll x={288} y={656} flap={18} />
      <path d="M442 746h72v62h-72z" fill="#5f8a7c" />
      <path d="M514 746l28-9v60l-28 11z" fill="#4a7164" />
      <path d="M442 746l28-9h72l-28 9z" fill="#7aa294" />
      <path d="M456 716h54v26h-54z" fill="#d9a441" />
      <path d="M510 716l22-7v26l-22 7z" fill="#b5842c" />
      <path d="M456 716l22-7h54l-22 7z" fill="#ebc06a" />
    </svg>
  )
}
