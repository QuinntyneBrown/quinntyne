export type ArtworkId =
  | "dj-skate-nights"
  | "ago-free-wednesday"
  | "massey-steely-dan"
  | "rom-this-land"
  | "tso-star-wars"
  | "harbourfront-kuumba"
  | "tiff-top-ten"
  | "massey-yamato"
  | "second-city-93"
  | "ago-future-geographies"
  | "nbc-coppelius"
  | "rom-raptors";

export const TORONTO_SKYLINE_IMAGE = {
  src400: "../images/1517935706615-2717063c2225-400.webp",
  src960: "../images/1517935706615-2717063c2225-960.webp",
  alt: "Toronto skyline along Lake Ontario under an evening sky",
};

function encodeSvg(svg: string): string {
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(svg.replace(/\s+/g, " ").trim())
  );
}

const POSTER_SVGS: Record<ArtworkId, string> = {
  "dj-skate-nights": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#132232"/>
          <stop offset="100%" stop-color="#21465e"/>
        </linearGradient>
        <radialGradient id="glow" cx="72%" cy="32%" r="55%">
          <stop offset="0%" stop-color="#ff9978" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#ff9978" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <rect width="800" height="500" fill="url(#glow)"/>
      <circle cx="570" cy="180" r="140" fill="none" stroke="#8db5e6" stroke-width="2" stroke-opacity="0.4"/>
      <circle cx="570" cy="180" r="100" fill="none" stroke="#f3f3eb" stroke-width="2" stroke-opacity="0.35"/>
      <circle cx="570" cy="180" r="62" fill="#e06543" fill-opacity="0.9"/>
      <circle cx="570" cy="180" r="14" fill="#132232"/>
      <path d="M0 360 Q200 310 400 365 T800 350 L800 500 L0 500 Z" fill="#cde2d2" fill-opacity="0.16"/>
      <path d="M0 410 Q240 375 480 420 T800 400" fill="none" stroke="#f3f3eb" stroke-width="3" stroke-opacity="0.65"/>
      <path d="M70 438 Q280 398 510 442 T780 424" fill="none" stroke="#8bd9ab" stroke-width="2" stroke-opacity="0.7"/>
      <rect x="78" y="88" width="12" height="210" rx="6" fill="#f3f3eb" fill-opacity="0.85"/>
      <rect x="114" y="140" width="12" height="158" rx="6" fill="#ff9978"/>
      <rect x="150" y="110" width="12" height="188" rx="6" fill="#8bd9ab"/>
      <rect x="186" y="168" width="12" height="130" rx="6" fill="#f3f3eb" fill-opacity="0.6"/>
      <rect x="222" y="128" width="12" height="170" rx="6" fill="#f2b963"/>
    </svg>`,
  "ago-free-wednesday": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#202621"/>
          <stop offset="100%" stop-color="#353e36"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <path d="M-20 390 C140 120 420 90 820 260 L820 500 L-20 500 Z" fill="#f0f0e9" fill-opacity="0.09"/>
      <path d="M60 440 C210 175 490 150 780 310" fill="none" stroke="#f2b963" stroke-width="5"/>
      <path d="M40 470 C215 215 500 190 790 345" fill="none" stroke="#f3f3eb" stroke-width="2" stroke-opacity="0.5"/>
      <rect x="96" y="76" width="150" height="205" rx="8" fill="#faf9f6"/>
      <rect x="114" y="96" width="114" height="165" fill="#bd381b"/>
      <circle cx="171" cy="178" r="38" fill="#f2b963"/>
      <rect x="278" y="106" width="136" height="175" rx="8" fill="#faf9f6" fill-opacity="0.92"/>
      <rect x="294" y="122" width="104" height="143" fill="#2d694b"/>
      <path d="M294 265 L346 165 L398 265 Z" fill="#e6f0e8"/>
      <rect x="446" y="64" width="144" height="217" rx="8" fill="#faf9f6" fill-opacity="0.88"/>
      <rect x="462" y="80" width="112" height="185" fill="#2f5a8a"/>
      <circle cx="518" cy="148" r="30" fill="#ffdbc7"/>
    </svg>`,
  "massey-steely-dan": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#402218"/>
          <stop offset="100%" stop-color="#1b201c"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <path d="M160 480 V230 A240 240 0 0 1 640 230 V480" fill="none" stroke="#f2b963" stroke-width="4" stroke-opacity="0.7"/>
      <path d="M210 480 V245 A190 190 0 0 1 590 245 V480" fill="none" stroke="#ff9978" stroke-width="3" stroke-opacity="0.55"/>
      <path d="M260 480 V260 A140 140 0 0 1 540 260 V480" fill="#bd381b" fill-opacity="0.28"/>
      <circle cx="400" cy="255" r="108" fill="#161a17" stroke="#f2b963" stroke-width="3"/>
      <circle cx="400" cy="255" r="82" fill="none" stroke="#f3f3eb" stroke-width="1.5" stroke-opacity="0.35"/>
      <circle cx="400" cy="255" r="56" fill="none" stroke="#f3f3eb" stroke-width="1.5" stroke-opacity="0.35"/>
      <circle cx="400" cy="255" r="34" fill="#e06543"/>
      <circle cx="400" cy="255" r="8" fill="#faf9f6"/>
      <line x1="80" y1="430" x2="720" y2="430" stroke="#f2b963" stroke-width="2" stroke-opacity="0.4"/>
    </svg>`,
  "rom-this-land": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#244870"/>
          <stop offset="55%" stop-color="#8db5e6"/>
          <stop offset="100%" stop-color="#fae3bc"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#sky)"/>
      <circle cx="620" cy="128" r="46" fill="#faf9f6" fill-opacity="0.88"/>
      <path d="M0 325 L145 205 L285 280 L455 155 L615 268 L800 190 L800 500 L0 500 Z" fill="#1f3b5c"/>
      <path d="M0 365 L195 255 L360 330 L560 225 L800 320 L800 500 L0 500 Z" fill="#254e38"/>
      <path d="M0 412 Q220 370 430 418 T800 402 L800 500 L0 500 Z" fill="#bd381b" fill-opacity="0.88"/>
      <path d="M120 435 L155 240 L176 435 Z" fill="#161a17"/>
      <path d="M155 240 C190 250 225 232 252 246" fill="none" stroke="#161a17" stroke-width="10" stroke-linecap="round"/>
      <path d="M155 276 C192 288 228 272 258 286" fill="none" stroke="#161a17" stroke-width="9" stroke-linecap="round"/>
      <polygon points="560,70 720,165 650,270 495,180" fill="#faf9f6" fill-opacity="0.14" stroke="#faf9f6" stroke-width="2" stroke-opacity="0.35"/>
    </svg>`,
  "tso-star-wars": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <radialGradient id="space" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stop-color="#1f3b5c"/>
          <stop offset="100%" stop-color="#0f151b"/>
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="url(#space)"/>
      <circle cx="110" cy="90" r="2.5" fill="#faf9f6"/>
      <circle cx="215" cy="64" r="2" fill="#f2b963"/>
      <circle cx="670" cy="82" r="3" fill="#faf9f6"/>
      <circle cx="720" cy="175" r="2" fill="#ffdbc7"/>
      <circle cx="145" cy="210" r="2" fill="#8db5e6"/>
      <circle cx="590" cy="110" r="1.8" fill="#faf9f6"/>
      <circle cx="290" cy="135" r="1.8" fill="#faf9f6"/>
      <circle cx="400" cy="230" r="145" fill="none" stroke="#f2b963" stroke-width="2" stroke-opacity="0.45"/>
      <circle cx="400" cy="230" r="105" fill="none" stroke="#f2b963" stroke-width="2.5" stroke-opacity="0.65"/>
      <circle cx="400" cy="230" r="64" fill="#f2b963" fill-opacity="0.18" stroke="#f2b963" stroke-width="2"/>
      <path d="M120 455 Q400 285 680 455" fill="none" stroke="#ff9978" stroke-width="4"/>
      <path d="M175 455 Q400 328 625 455" fill="none" stroke="#f3f3eb" stroke-width="2.5" stroke-opacity="0.7"/>
      <path d="M235 455 Q400 368 565 455" fill="none" stroke="#8db5e6" stroke-width="2" stroke-opacity="0.7"/>
      <line x1="400" y1="60" x2="400" y2="390" stroke="#faf9f6" stroke-width="1.5" stroke-opacity="0.25"/>
      <line x1="230" y1="230" x2="570" y2="230" stroke="#faf9f6" stroke-width="1.5" stroke-opacity="0.25"/>
    </svg>`,
  "harbourfront-kuumba": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <rect width="800" height="500" fill="#1b201c"/>
      <rect x="0" y="0" width="266" height="500" fill="#bd381b" fill-opacity="0.9"/>
      <rect x="266" y="0" width="268" height="500" fill="#9e6108" fill-opacity="0.92"/>
      <rect x="534" y="0" width="266" height="500" fill="#254e38" fill-opacity="0.95"/>
      <circle cx="400" cy="250" r="150" fill="#161a17"/>
      <polygon points="400,126 510,250 400,374 290,250" fill="#f2b963"/>
      <circle cx="400" cy="250" r="54" fill="#bd381b"/>
      <circle cx="400" cy="250" r="22" fill="#faf9f6"/>
      <path d="M40 90 L180 90 L110 210 Z" fill="#faf9f6" fill-opacity="0.22"/>
      <path d="M620 290 L760 290 L690 410 Z" fill="#faf9f6" fill-opacity="0.22"/>
    </svg>`,
  "tiff-top-ten": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <rect width="800" height="500" fill="#161a17"/>
      <polygon points="150,250 760,60 760,440" fill="#f2b963" fill-opacity="0.16"/>
      <rect x="70" y="88" width="660" height="324" rx="14" fill="none" stroke="#f3f3eb" stroke-width="3" stroke-opacity="0.5"/>
      <rect x="108" y="124" width="584" height="252" fill="#202621" stroke="#e06543" stroke-width="3"/>
      <g fill="#faf9f6" fill-opacity="0.7">
        <rect x="112" y="96" width="24" height="16" rx="3"/>
        <rect x="164" y="96" width="24" height="16" rx="3"/>
        <rect x="216" y="96" width="24" height="16" rx="3"/>
        <rect x="268" y="96" width="24" height="16" rx="3"/>
        <rect x="320" y="96" width="24" height="16" rx="3"/>
        <rect x="372" y="96" width="24" height="16" rx="3"/>
        <rect x="424" y="96" width="24" height="16" rx="3"/>
        <rect x="476" y="96" width="24" height="16" rx="3"/>
        <rect x="528" y="96" width="24" height="16" rx="3"/>
        <rect x="580" y="96" width="24" height="16" rx="3"/>
        <rect x="632" y="96" width="24" height="16" rx="3"/>
      </g>
      <circle cx="400" cy="250" r="72" fill="#bd381b"/>
      <polygon points="382,216 442,250 382,284" fill="#faf9f6"/>
    </svg>`,
  "massey-yamato": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <rect width="800" height="500" fill="#201614"/>
      <circle cx="400" cy="250" r="215" fill="none" stroke="#ff9978" stroke-width="2" stroke-opacity="0.35"/>
      <circle cx="400" cy="250" r="170" fill="none" stroke="#f2b963" stroke-width="3" stroke-opacity="0.5"/>
      <circle cx="400" cy="250" r="126" fill="#bd381b" stroke="#faf9f6" stroke-width="5"/>
      <circle cx="400" cy="250" r="88" fill="#faf9f6"/>
      <circle cx="400" cy="250" r="32" fill="#bd381b"/>
      <line x1="150" y1="95" x2="365" y2="235" stroke="#f2b963" stroke-width="12" stroke-linecap="round"/>
      <line x1="650" y1="95" x2="435" y2="235" stroke="#f2b963" stroke-width="12" stroke-linecap="round"/>
    </svg>`,
  "second-city-93": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <rect width="800" height="500" fill="#152436"/>
      <path d="M0 0 Q140 240 0 500 Z" fill="#8f2410"/>
      <path d="M800 0 Q660 240 800 500 Z" fill="#8f2410"/>
      <polygon points="400,20 220,470 580,470" fill="#f2b963" fill-opacity="0.22"/>
      <rect x="200" y="128" width="400" height="220" rx="18" fill="#202621" stroke="#f2b963" stroke-width="5"/>
      <circle cx="400" cy="238" r="52" fill="#ff9978"/>
      <rect x="394" y="290" width="12" height="125" fill="#faf9f6"/>
      <rect x="348" y="408" width="104" height="14" rx="7" fill="#faf9f6"/>
      <circle cx="235" cy="160" r="7" fill="#f2b963"/>
      <circle cx="565" cy="160" r="7" fill="#f2b963"/>
      <circle cx="235" cy="316" r="7" fill="#f2b963"/>
      <circle cx="565" cy="316" r="7" fill="#f2b963"/>
    </svg>`,
  "ago-future-geographies": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#16291c"/>
          <stop offset="100%" stop-color="#1f3b5c"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <path d="M-20 120 Q200 60 400 135 T820 110" fill="none" stroke="#8bd9ab" stroke-width="3" stroke-opacity="0.7"/>
      <path d="M-20 190 Q220 130 420 205 T820 175" fill="none" stroke="#8db5e6" stroke-width="3" stroke-opacity="0.7"/>
      <path d="M-20 265 Q190 215 390 285 T820 250" fill="none" stroke="#f2b963" stroke-width="3.5" stroke-opacity="0.85"/>
      <path d="M-20 345 Q240 285 450 360 T820 330" fill="none" stroke="#ff9978" stroke-width="3.5" stroke-opacity="0.85"/>
      <path d="M-20 425 Q210 370 420 435 T820 410" fill="none" stroke="#faf9f6" stroke-width="2" stroke-opacity="0.5"/>
      <circle cx="560" cy="240" r="112" fill="none" stroke="#faf9f6" stroke-width="2.5" stroke-opacity="0.55"/>
      <circle cx="560" cy="240" r="68" fill="#8bd9ab" fill-opacity="0.22"/>
    </svg>`,
  "nbc-coppelius": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2b1e28"/>
          <stop offset="100%" stop-color="#161a17"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <path d="M100 450 C220 160 580 160 700 450" fill="none" stroke="#ffdbc7" stroke-width="3" stroke-opacity="0.55"/>
      <path d="M160 440 C260 220 540 220 640 440" fill="#ff9978" fill-opacity="0.16"/>
      <path d="M210 375 C320 265 480 265 590 140" fill="none" stroke="#f2b963" stroke-width="6" stroke-linecap="round"/>
      <path d="M210 340 C340 225 495 215 625 96" fill="none" stroke="#ff9978" stroke-width="4" stroke-linecap="round"/>
      <circle cx="400" cy="235" r="46" fill="#faf9f6" fill-opacity="0.9"/>
      <circle cx="400" cy="235" r="18" fill="#bd381b"/>
    </svg>`,
  "rom-raptors": `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#33200a"/>
          <stop offset="100%" stop-color="#1b201c"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <path d="M0 370 L800 330 L800 500 L0 500 Z" fill="#5e3808" fill-opacity="0.65"/>
      <path d="M0 420 L800 390 L800 500 L0 500 Z" fill="#402218" fill-opacity="0.8"/>
      <path d="M210 355 C235 230 330 140 485 125 C555 120 620 155 645 190 C570 198 515 215 470 250 C435 280 418 320 425 360 Z" fill="#e06543"/>
      <path d="M280 230 L425 145 M310 265 L485 162 M340 302 L530 185" stroke="#f2b963" stroke-width="6" stroke-linecap="round"/>
      <circle cx="540" cy="164" r="11" fill="#161a17"/>
      <circle cx="544" cy="161" r="3.5" fill="#faf9f6"/>
    </svg>`,
};

export function createEventPosterUri(artworkId: ArtworkId): string {
  return encodeSvg(POSTER_SVGS[artworkId]);
}
