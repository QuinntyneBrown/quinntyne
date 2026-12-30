function toDataUri(svg) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.trim());
}

const ART_SVGS = {
  "local://camera-front": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#eceae2"/><stop offset="100%" stop-color="#dad7cc"/></linearGradient>
      <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5f4ef"/><stop offset="60%" stop-color="#cfd1cb"/><stop offset="100%" stop-color="#a5a9a1"/></linearGradient>
      <radialGradient id="lens" cx="38%" cy="35%" r="60%"><stop offset="0%" stop-color="#5a7b99"/><stop offset="45%" stop-color="#1b2631"/><stop offset="100%" stop-color="#0d1115"/></radialGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <ellipse cx="400" cy="462" rx="235" ry="26" fill="#161a17" opacity="0.14"/>
    <rect x="172" y="182" width="456" height="258" rx="22" fill="#232724"/>
    <path d="M172 204 q0 -22 22 -22 h412 q22 0 22 22 v48 h-456 z" fill="url(#plate)"/>
    <rect x="204" y="156" width="58" height="26" rx="6" fill="#b7bbb3"/>
    <rect x="524" y="154" width="64" height="28" rx="6" fill="#b7bbb3"/>
    <rect x="355" y="158" width="90" height="24" rx="4" fill="#8f948c"/>
    <rect x="218" y="198" width="64" height="36" rx="7" fill="#1a1f1c" stroke="#7d827a" stroke-width="3"/>
    <rect x="230" y="207" width="40" height="18" rx="3" fill="#426d9e" opacity="0.72"/>
    <circle cx="566" cy="216" r="14" fill="#bd381b"/>
    <circle cx="420" cy="324" r="108" fill="#c8cbc4" stroke="#8c9189" stroke-width="4"/>
    <circle cx="420" cy="324" r="90" fill="#1e2320"/>
    <circle cx="420" cy="324" r="71" fill="#2b312d" stroke="#545b55" stroke-width="2"/>
    <circle cx="420" cy="324" r="55" fill="url(#lens)"/>
    <circle cx="397" cy="302" r="12" fill="#ffffff" opacity="0.3"/>
    <circle cx="436" cy="342" r="6" fill="#8db5e6" opacity="0.5"/>
    <rect x="192" y="266" width="94" height="150" rx="12" fill="#1a1e1b" opacity="0.55"/>
  </svg>`,

  "local://camera-kit": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#e8e6dd"/>
    <ellipse cx="400" cy="466" rx="270" ry="22" fill="#161a17" opacity="0.12"/>
    <rect x="145" y="160" width="330" height="155" rx="20" fill="#d5d7d1" stroke="#8a9087" stroke-width="4"/>
    <circle cx="220" cy="238" r="34" fill="#232724" stroke="#7d827a" stroke-width="4"/>
    <circle cx="220" cy="238" r="12" fill="#bd381b"/>
    <circle cx="315" cy="238" r="42" fill="#232724" stroke="#9ea39b" stroke-width="4"/>
    <line x1="315" y1="205" x2="315" y2="238" stroke="#f3f3eb" stroke-width="4" stroke-linecap="round"/>
    <rect x="385" y="206" width="60" height="64" rx="8" fill="#2b312d"/>
    <rect x="520" y="172" width="135" height="135" rx="18" fill="#232724"/>
    <circle cx="587" cy="239" r="48" fill="#161a17" stroke="#50564e" stroke-width="6"/>
    <rect x="160" y="352" width="135" height="88" rx="10" fill="#202621"/>
    <rect x="176" y="370" width="46" height="14" rx="3" fill="#e06543"/>
    <rect x="320" y="352" width="135" height="88" rx="10" fill="#202621"/>
    <rect x="336" y="370" width="46" height="14" rx="3" fill="#e06543"/>
    <rect x="495" y="362" width="160" height="72" rx="12" fill="#8b5a3c"/>
  </svg>`,

  "local://keyboard-top": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#edece5"/><stop offset="100%" stop-color="#dad9cf"/></linearGradient></defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <ellipse cx="400" cy="436" rx="292" ry="28" fill="#161a17" opacity="0.14"/>
    <rect x="115" y="185" width="570" height="228" rx="18" fill="#2b312c" stroke="#1b201c" stroke-width="5"/>
    <rect x="132" y="202" width="536" height="194" rx="10" fill="#1c201d"/>
    <g fill="#f3f3eb">
      <rect x="145" y="214" width="36" height="28" rx="4" fill="#bd381b"/>
      <rect x="187" y="214" width="34" height="28" rx="4"/><rect x="226" y="214" width="34" height="28" rx="4"/>
      <rect x="265" y="214" width="34" height="28" rx="4"/><rect x="304" y="214" width="34" height="28" rx="4"/>
      <rect x="348" y="214" width="34" height="28" rx="4"/><rect x="387" y="214" width="34" height="28" rx="4"/>
      <rect x="426" y="214" width="34" height="28" rx="4"/><rect x="465" y="214" width="34" height="28" rx="4"/>
      <rect x="509" y="214" width="34" height="28" rx="4"/><rect x="548" y="214" width="34" height="28" rx="4"/>
      <rect x="587" y="214" width="34" height="28" rx="4"/>
      <circle cx="642" cy="228" r="14" fill="#8a9489" stroke="#f3f3eb" stroke-width="2"/>
    </g>
    <g fill="#e6e7df">
      <rect x="145" y="250" width="48" height="28" rx="4" fill="#50564e"/>
      <rect x="198" y="250" width="34" height="28" rx="4"/><rect x="237" y="250" width="34" height="28" rx="4"/>
      <rect x="276" y="250" width="34" height="28" rx="4"/><rect x="315" y="250" width="34" height="28" rx="4"/>
      <rect x="354" y="250" width="34" height="28" rx="4"/><rect x="393" y="250" width="34" height="28" rx="4"/>
      <rect x="432" y="250" width="34" height="28" rx="4"/><rect x="471" y="250" width="34" height="28" rx="4"/>
      <rect x="510" y="250" width="34" height="28" rx="4"/><rect x="549" y="250" width="34" height="28" rx="4"/>
      <rect x="588" y="250" width="67" height="28" rx="4" fill="#50564e"/>
      <rect x="145" y="284" width="60" height="28" rx="4" fill="#50564e"/>
      <rect x="210" y="284" width="34" height="28" rx="4"/><rect x="249" y="284" width="34" height="28" rx="4"/>
      <rect x="288" y="284" width="34" height="28" rx="4"/><rect x="327" y="284" width="34" height="28" rx="4"/>
      <rect x="366" y="284" width="34" height="28" rx="4"/><rect x="405" y="284" width="34" height="28" rx="4"/>
      <rect x="444" y="284" width="34" height="28" rx="4"/><rect x="483" y="284" width="34" height="28" rx="4"/>
      <rect x="522" y="284" width="34" height="28" rx="4"/>
      <rect x="561" y="284" width="94" height="28" rx="4" fill="#2d694b"/>
      <rect x="145" y="318" width="76" height="28" rx="4" fill="#50564e"/>
      <rect x="226" y="318" width="34" height="28" rx="4"/><rect x="265" y="318" width="34" height="28" rx="4"/>
      <rect x="304" y="318" width="34" height="28" rx="4"/><rect x="343" y="318" width="34" height="28" rx="4"/>
      <rect x="382" y="318" width="34" height="28" rx="4"/><rect x="421" y="318" width="34" height="28" rx="4"/>
      <rect x="460" y="318" width="34" height="28" rx="4"/><rect x="499" y="318" width="34" height="28" rx="4"/>
      <rect x="538" y="318" width="52" height="28" rx="4" fill="#50564e"/>
      <rect x="595" y="318" width="34" height="28" rx="4" fill="#50564e"/>
    </g>
    <g fill="#50564e">
      <rect x="145" y="352" width="44" height="28" rx="4"/><rect x="194" y="352" width="44" height="28" rx="4"/>
      <rect x="243" y="352" width="228" height="28" rx="4" fill="#f3f3eb"/>
      <rect x="476" y="352" width="40" height="28" rx="4"/><rect x="521" y="352" width="34" height="28" rx="4"/>
      <rect x="560" y="352" width="34" height="28" rx="4"/><rect x="599" y="352" width="34" height="28" rx="4"/>
    </g>
  </svg>`,

  "local://keyboard-detail": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#e7e6de"/>
    <rect x="130" y="130" width="540" height="340" rx="22" fill="#232824"/>
    <rect x="172" y="176" width="118" height="118" rx="14" fill="#f3f3eb" stroke="#b6bfb5" stroke-width="4"/>
    <rect x="314" y="176" width="118" height="118" rx="14" fill="#f3f3eb" stroke="#b6bfb5" stroke-width="4"/>
    <rect x="172" y="318" width="260" height="110" rx="14" fill="#2d694b"/>
    <circle cx="554" cy="242" r="72" fill="#353e36" stroke="#b6bfb5" stroke-width="6"/>
    <circle cx="554" cy="242" r="54" fill="#1b201c"/>
    <line x1="554" y1="196" x2="554" y2="232" stroke="#f3f3eb" stroke-width="6" stroke-linecap="round"/>
    <rect x="488" y="354" width="132" height="74" rx="14" fill="#f2b963"/>
    <rect x="536" y="374" width="36" height="34" rx="4" fill="#ffffff"/>
  </svg>`,

  "local://kettle-profile": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2efe7"/><stop offset="100%" stop-color="#e2ddd1"/></linearGradient>
      <linearGradient id="body" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#353b36"/><stop offset="40%" stop-color="#1d221e"/><stop offset="100%" stop-color="#141815"/></linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <ellipse cx="400" cy="466" rx="220" ry="22" fill="#161a17" opacity="0.14"/>
    <rect x="230" y="424" width="340" height="28" rx="8" fill="#202621"/>
    <circle cx="520" cy="438" r="9" fill="#50564e" stroke="#b6bfb5" stroke-width="2"/>
    <rect x="260" y="431" width="56" height="14" rx="3" fill="#161a17"/>
    <path d="M295 210 h195 l24 214 h-243 z" fill="url(#body)"/>
    <path d="M295 210 q97 -18 195 0 v18 h-195 z" fill="#2a302b"/>
    <rect x="372" y="182" width="42" height="18" rx="6" fill="#8b5a3c"/>
    <path d="M285 370 C210 365 205 265 162 232" fill="none" stroke="#222723" stroke-width="18" stroke-linecap="round"/>
    <path d="M495 240 C568 240 582 325 566 378" fill="none" stroke="#1e231f" stroke-width="22" stroke-linecap="round"/>
    <path d="M558 312 C568 336 568 360 564 378" fill="none" stroke="#8b5a3c" stroke-width="22" stroke-linecap="round"/>
  </svg>`,

  "local://kettle-base": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#ece8de"/>
    <rect x="140" y="140" width="520" height="320" rx="28" fill="#1f2420"/>
    <circle cx="400" cy="276" r="102" fill="#141815" stroke="#424941" stroke-width="6"/>
    <circle cx="400" cy="276" r="34" fill="#2e352f"/>
    <rect x="200" y="392" width="132" height="44" rx="8" fill="#111412" stroke="#424941" stroke-width="2"/>
    <text x="234" y="422" font-family="monospace" font-size="24" fill="#8bd9ab">93°C</text>
    <circle cx="572" cy="414" r="24" fill="#353e36" stroke="#b6bfb5" stroke-width="3"/>
  </svg>`,

  "local://strap-coiled": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#ecebe4"/>
    <ellipse cx="400" cy="456" rx="210" ry="22" fill="#161a17" opacity="0.14"/>
    <circle cx="385" cy="300" r="138" fill="none" stroke="#9aa09a" stroke-width="46"/>
    <circle cx="385" cy="300" r="92" fill="none" stroke="#7c827c" stroke-width="28"/>
    <rect x="466" y="264" width="132" height="54" rx="10" fill="#2e352f"/>
    <circle cx="622" cy="291" r="24" fill="#bd381b" stroke="#161a17" stroke-width="5"/>
    <rect x="204" y="396" width="110" height="36" rx="8" fill="#50564e"/>
    <circle cx="176" cy="414" r="20" fill="#bd381b" stroke="#161a17" stroke-width="5"/>
  </svg>`,

  "local://strap-anchors": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#e9e8e0"/>
    <g stroke="#232724" stroke-width="10" fill="none">
      <path d="M220 180 C160 180 160 280 220 280"/>
      <path d="M580 180 C640 180 640 280 580 280"/>
      <path d="M220 340 C160 340 160 440 220 440"/>
      <path d="M580 340 C640 340 640 440 580 440"/>
    </g>
    <circle cx="240" cy="230" r="42" fill="#bd381b" stroke="#161a17" stroke-width="8"/>
    <circle cx="560" cy="230" r="42" fill="#bd381b" stroke="#161a17" stroke-width="8"/>
    <circle cx="240" cy="390" r="42" fill="#bd381b" stroke="#161a17" stroke-width="8"/>
    <circle cx="560" cy="390" r="42" fill="#bd381b" stroke="#161a17" stroke-width="8"/>
    <rect x="342" y="254" width="116" height="116" rx="14" fill="#2b312d"/>
    <circle cx="400" cy="312" r="24" fill="#b6bfb5"/>
  </svg>`,

  "local://desk-shelf-front": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f1eee7"/><stop offset="100%" stop-color="#dedad0"/></linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#7c5236"/><stop offset="50%" stop-color="#68432b"/><stop offset="100%" stop-color="#583722"/></linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <ellipse cx="400" cy="436" rx="285" ry="22" fill="#161a17" opacity="0.14"/>
    <rect x="172" y="314" width="38" height="106" rx="5" fill="#232824"/>
    <rect x="590" y="314" width="38" height="106" rx="5" fill="#232824"/>
    <rect x="224" y="348" width="352" height="18" rx="4" fill="#353e36"/>
    <rect x="130" y="276" width="540" height="44" rx="8" fill="url(#wood)"/>
    <path d="M138 292 h524 M138 306 h524" stroke="#472c1a" stroke-width="2" opacity="0.45"/>
    <rect x="235" y="248" width="126" height="28" rx="4" fill="#2e352f"/>
    <rect x="444" y="218" width="64" height="58" rx="6" fill="#d3d2ca" stroke="#8a9489" stroke-width="2"/>
    <circle cx="476" cy="247" r="14" fill="#bd381b" opacity="0.82"/>
  </svg>`,

  "local://desk-shelf-grain": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#ebe7dd"/>
    <rect x="90" y="155" width="620" height="150" rx="14" fill="#6b452c"/>
    <path d="M105 186 Q290 164 470 192 T695 182" fill="none" stroke="#4a2e1c" stroke-width="5" opacity="0.55"/>
    <path d="M105 228 Q310 250 510 220 T695 234" fill="none" stroke="#4a2e1c" stroke-width="5" opacity="0.45"/>
    <path d="M105 270 Q280 252 460 278 T695 268" fill="none" stroke="#8b5e3c" stroke-width="4" opacity="0.4"/>
    <rect x="145" y="305" width="510" height="125" rx="10" fill="#232824"/>
    <rect x="175" y="332" width="450" height="70" rx="6" fill="#b48a62"/>
  </svg>`,

  "local://dripper-front": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#f1efe8"/>
    <ellipse cx="400" cy="472" rx="165" ry="20" fill="#161a17" opacity="0.13"/>
    <path d="M300 296 h200 l26 154 q2 14 -14 14 h-224 q-16 0 -14 -14 z" fill="#ffffff" opacity="0.72" stroke="#8a9489" stroke-width="5"/>
    <path d="M312 372 h176 l14 78 h-204 z" fill="#6b4226" opacity="0.75"/>
    <path d="M500 326 C562 326 564 414 510 420" fill="none" stroke="#8a9489" stroke-width="10" stroke-linecap="round"/>
    <rect x="274" y="280" width="252" height="22" rx="8" fill="#f7f6f1" stroke="#c8cbc4" stroke-width="4"/>
    <path d="M294 148 h212 l-26 132 h-160 z" fill="#faf9f6" stroke="#c8cbc4" stroke-width="4"/>
    <path d="M506 176 C552 176 552 246 490 250" fill="none" stroke="#d5d4cc" stroke-width="14" stroke-linecap="round"/>
  </svg>`,

  "local://dripper-top": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#eceae1"/>
    <circle cx="330" cy="300" r="162" fill="#faf9f6" stroke="#c8cbc4" stroke-width="8"/>
    <circle cx="330" cy="300" r="118" fill="#f0efe8" stroke="#d3d2ca" stroke-width="4"/>
    <circle cx="330" cy="264" r="11" fill="#353e36"/>
    <circle cx="298" cy="322" r="11" fill="#353e36"/>
    <circle cx="362" cy="322" r="11" fill="#353e36"/>
    <rect x="530" y="180" width="142" height="240" rx="14" fill="#f7f6f0" stroke="#b6bfb5" stroke-width="4"/>
    <path d="M548 216 h106 M548 242 h106 M548 268 h106 M548 294 h106" stroke="#d3d2ca" stroke-width="4"/>
  </svg>`,

  "local://headphones-front": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#ecebe4"/>
    <ellipse cx="400" cy="468" rx="185" ry="20" fill="#161a17" opacity="0.14"/>
    <path d="M236 310 C236 162 564 162 564 310" fill="none" stroke="#2c322e" stroke-width="28" stroke-linecap="round"/>
    <path d="M274 224 C340 184 460 184 526 224" fill="none" stroke="#4c534d" stroke-width="14" stroke-linecap="round"/>
    <rect x="206" y="294" width="66" height="148" rx="33" fill="#232824" stroke="#50564e" stroke-width="4"/>
    <rect x="218" y="312" width="42" height="112" rx="21" fill="#3a413b"/>
    <rect x="528" y="294" width="66" height="148" rx="33" fill="#232824" stroke="#50564e" stroke-width="4"/>
    <rect x="540" y="312" width="42" height="112" rx="21" fill="#3a413b"/>
    <rect x="268" y="308" width="24" height="120" rx="12" fill="#161a17"/>
    <rect x="508" y="308" width="24" height="120" rx="12" fill="#161a17"/>
  </svg>`,

  "local://headphones-cup": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#e7e6de"/>
    <rect x="240" y="100" width="320" height="400" rx="160" fill="#202621" stroke="#424941" stroke-width="10"/>
    <rect x="285" y="145" width="230" height="310" rx="115" fill="#2e352f" stroke="#676c66" stroke-width="4"/>
    <circle cx="400" cy="300" r="68" fill="#181c19" opacity="0.85"/>
  </svg>`,

  "local://bike-stand-side": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#ecece4"/>
    <ellipse cx="400" cy="480" rx="195" ry="18" fill="#161a17" opacity="0.14"/>
    <line x1="400" y1="150" x2="400" y2="412" stroke="#2d694b" stroke-width="22" stroke-linecap="round"/>
    <line x1="400" y1="362" x2="255" y2="476" stroke="#232824" stroke-width="18" stroke-linecap="round"/>
    <line x1="400" y1="362" x2="545" y2="476" stroke="#232824" stroke-width="18" stroke-linecap="round"/>
    <line x1="400" y1="362" x2="400" y2="482" stroke="#353e36" stroke-width="14" stroke-linecap="round"/>
    <line x1="400" y1="184" x2="532" y2="184" stroke="#232824" stroke-width="20" stroke-linecap="round"/>
    <rect x="520" y="154" width="52" height="60" rx="10" fill="#bd381b"/>
    <rect x="336" y="254" width="64" height="24" rx="6" fill="#232824"/>
  </svg>`,

  "local://bike-stand-clamp": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#e8e8df"/>
    <rect x="140" y="264" width="280" height="72" rx="12" fill="#232824"/>
    <rect x="410" y="196" width="150" height="208" rx="22" fill="#bd381b"/>
    <circle cx="485" cy="300" r="46" fill="#161a17"/>
    <rect x="546" y="246" width="114" height="108" rx="18" fill="#2d694b"/>
  </svg>`,
};

const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <rect width="800" height="600" fill="#eceae2"/>
  <rect x="240" y="170" width="320" height="260" rx="18" fill="#d3d2ca" stroke="#676c66" stroke-width="4"/>
  <circle cx="400" cy="300" r="56" fill="#2d694b" opacity="0.25"/>
</svg>`;

const CACHE = new Map();

export function resolveArtwork(ref) {
  if (typeof ref === "string" && (ref.startsWith("./") || ref.startsWith("../")))
    return ref;
  const key = typeof ref === "string" && ART_SVGS[ref] ? ref : "__fallback__";
  if (!CACHE.has(key)) {
    CACHE.set(key, toDataUri(ART_SVGS[key] || FALLBACK_SVG));
  }
  return CACHE.get(key);
}
