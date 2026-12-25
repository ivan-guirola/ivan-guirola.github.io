let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const ridges = () => {
  let o = '';
  for (let i = 0, r = 118; r < 860; i++, r += 43) {
    const cx = 600, cy = 300, leg = 900, flare = r * 0.1;
    const d = `M${cx - r - flare} ${cy + leg}C${cx - r} ${cy + 300} ${cx - r} ${cy + 120} ${cx - r} ${cy}A${r} ${r * 1.04} 0 0 1 ${cx + r} ${cy}C${cx + r} ${cy + 120} ${cx + r} ${cy + 300} ${cx + r + flare} ${cy + leg}`;
    const dash = Array.from({ length: 8 }, () => `${Math.round(260 + random() * 620)} ${Math.round(42 + random() * 14)}`).join(' ');
    o += `<path d="${d}" stroke-dasharray="${dash}" stroke-dashoffset="${Math.round(random() * 700)}"/>`;
  }
  return o;
};
const check = (x, y, k, c, w) => `<path d="M${x - k} ${y + k * 0.05}l${k * 0.68} ${k * 0.68}l${k * 1.3} ${-k * 1.4}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cross = (x, y, k, c, w) => `<path d="M${x - k} ${y - k}l${2 * k} ${2 * k}m0 ${-2 * k}l${-2 * k} ${2 * k}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const receipt = (w, h, fill) => {
  const teeth = Array.from({ length: 8 }, () => `l${-w / 16} 22l${-w / 16} -22`).join('');
  return `<path d="M${-w / 2} ${-h / 2}H${w / 2}V${h / 2}${teeth}z" fill="${fill}"/>`;
};
const bars = (rows, c, h = 18) => rows.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`).join('');
const text = (x, y, size, c, value, extra = '') => `<text x="${x}" y="${y}" font-family="Display" font-weight="750" font-size="${size}" fill="${c}" letter-spacing="-1" ${extra}>${value}</text>`;
const code = (x, y, size, c, value, extra = '') => `<text x="${x}" y="${y}" font-family="Mono" font-weight="650" font-size="${size}" fill="${c}" ${extra}>${value}</text>`;

export const scenes = {
  'tools-shared-signals': ['#8b5cf6', () => { const k = '#1e0b3d'; const app = (y, label, listens) => `<g transform="translate(700 ${y})"><rect width="450" height="100" rx="20" fill="${listens ? '#fff' : '#ddd6fe'}"/>${code(30, 62, 34, k, label)}${listens ? check(392, 48, 18, '#15803d', 11) : cross(398, 50, 16, k, 10)}</g>`; return `
    <g stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 22"><path d="M500 372L690 112"/><path d="M500 372L690 242"/></g>
    <g fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"><path d="M372 300a120 120 0 0 1 0 160"/><path d="M412 260a180 180 0 0 1 0 240"/></g>
    <circle cx="240" cy="380" r="110" fill="#fff"/>${code(178, 394, 44, k, 'IdP')}
    ${app(60, 'mail', true)}${app(190, 'crm', true)}${app(320, 'expenses', false)}${app(450, 'hr', false)}
    ${text(50, 150, 76, k, 'CAEP')}`; }],
  'tools-step-up': ['#f59e0b', () => { const k = '#2b1a00'; const step = (x, y, label, fill) => `<g transform="translate(${x} ${y})"><rect width="320" height="${570 - y}" rx="18" fill="${fill}"/>${code(28, 60, 32, k, label)}</g>`; return `
    ${step(50, 450, 'acr: basic', '#fff7e6')}${step(440, 350, 'acr: mfa', '#fde68a')}${step(830, 250, 'acr: phr', '#fff')}
    ${text(50, 170, 72, k, 'RFC 9470')}`; }],
  'tools-token-exchange': ['#14b8a6', () => { const k = '#032622'; const card = (x, w, label, fill) => `<g transform="translate(${x} 250)"><rect width="${w}" height="190" rx="20" fill="${fill}"/>${code(28, 62, 30, k, label)}${bars([[28, 100, w * 0.6], [28, 134, w * 0.4]], k, 14)}</g>`; return `
    ${card(50, 300, 'sub: laura', '#fff')}${card(420, 340, 'act: assistant', '#ccfbf1')}${card(830, 320, 'act: booking', '#5eead4')}
    <g fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M364 345h40m-18-18l18 18-18 18"/><path d="M774 345h40m-18-18l18 18-18 18"/></g>
    ${text(50, 170, 72, k, 'RFC 8693')}`; }],
  'tools-mfa-attacks': ['#ff4f5e', () => { const k = '#2a0408'; return `
    <g transform="translate(330 318) rotate(-6)"><rect x="-150" y="-230" width="300" height="460" rx="44" fill="${k}"/><rect x="-124" y="-190" width="248" height="350" rx="16" fill="#fff"/>
      ${text(0, -110, 40, k, 'Approve', 'text-anchor="middle"')}${text(0, -64, 40, k, 'sign-in?', 'text-anchor="middle"')}
      <rect x="-96" y="0" width="192" height="58" rx="29" fill="#ff4f5e"/><rect x="-96" y="76" width="192" height="58" rx="29" fill="#ffd0d4"/></g>
    ${[0, 1, 2].map((i) => `<g transform="translate(${560 + i * 26} ${120 + i * 60}) rotate(${8 - i * 4})"><rect width="200" height="64" rx="18" fill="#fff" opacity="${1 - i * 0.25}"/>${bars([[24, 24, 150]], k, 16)}</g>`).join('')}
    <g transform="translate(900 360)"><path d="M0-170c70 40 130 50 170 50v120c0 100-80 160-170 200c-90-40-170-100-170-200v-120c40 0 100-10 170-50z" fill="${k}"/><circle cx="0" cy="40" r="74" fill="#fff"/><g fill="none" stroke="#ff4f5e" stroke-width="10" stroke-linecap="round"><path d="M-40 40a40 40 0 0 1 80 0v24"/><path d="M-18 44a18 18 0 0 1 36 0v34"/></g></g>`; }],
  'tools-b2c-policy': ['#6c4cff', () => { const k = '#160b4a'; const sheet = (x, y, r, fill, ink, tag) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-150" y="-190" width="300" height="380" rx="22" fill="${fill}"/>${code(-112, -122, 38, ink, tag)}${bars([[-112, -80, 200], [-84, -44, 170], [-84, -8, 120], [-112, 28, 150], [-84, 64, 190], [-112, 100, 90]], ink, 16)}</g>`; const steps = [140, 250, 360, 470]; return `
    ${sheet(250, 330, -12, '#a996ff', k, '&lt;Base&gt;')}${sheet(330, 316, -3, '#d6ccff', k, '&lt;Ext&gt;')}${sheet(410, 304, 7, '#fff', k, '&lt;RP&gt;')}
    <path d="M590 310h120" stroke="#fff" stroke-width="16" stroke-linecap="round"/><path d="M690 282l30 28-30 28" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M840 ${steps[0]}V${steps[3]}" stroke="${k}" stroke-width="14"/>
    ${steps.map((y, i) => `<circle cx="840" cy="${y}" r="38" fill="${i === 3 ? '#ffd23f' : '#fff'}"/>${code(840, y + 14, 38, k, i + 1, 'text-anchor="middle"')}${bars([[904, y - 12, [190, 150, 210, 130][i]]], i === 3 ? '#ffd23f' : '#fff', 24)}`).join('')}`; }],
  'tools-journey': ['#ff6a4b', () => { const k = '#1d0b06'; return `
    <g fill="none" stroke="${k}" stroke-width="15" stroke-linecap="round">
      <path d="M190 330H300"/><path d="M520 285C610 285 590 165 690 165"/><path d="M810 165H905"/>
      <path d="M520 375C610 375 620 490 735 490"/>
      <path d="M738 536C640 612 440 600 414 484" stroke-dasharray="1 31"/></g>
    <circle cx="118" cy="330" r="74" fill="${k}"/><circle cx="118" cy="306" r="23" fill="#fff"/><path d="M74 374c0-30 18-46 44-46s44 16 44 46a74 74 0 0 1-88 0z" fill="#fff"/>
    <rect x="300" y="212" width="220" height="236" rx="34" fill="#fff" stroke="${k}" stroke-width="15"/>
    <path d="M377 300v-22a33 33 0 0 1 66 0v22" fill="none" stroke="${k}" stroke-width="15"/><rect x="355" y="296" width="110" height="76" rx="14" fill="${k}"/>
    <g fill="${k}">${[0, 1, 2, 3].map((i) => `<circle cx="${356 + i * 36}" cy="406" r="10"/>`).join('')}</g>
    <rect x="690" y="52" width="124" height="226" rx="28" fill="#fff" stroke="${k}" stroke-width="15"/><rect x="718" y="122" width="68" height="62" rx="12" fill="#ff6a4b"/>${check(748, 154, 15, '#fff', 9)}<rect x="734" y="240" width="36" height="9" rx="4" fill="${k}"/>
    <circle cx="1015" cy="165" r="112" fill="${k}"/>${check(1006, 172, 50, '#fff', 26)}
    <circle cx="835" cy="490" r="96" fill="#fff" stroke="${k}" stroke-width="15"/><path d="M800 455l70 70M870 455l-70 70" stroke="${k}" stroke-width="24" stroke-linecap="round"/>`; }],
  'tools-passkeys': ['#c8f44a', () => { const k = '#141c02'; return `
    <g fill="none" stroke="${k}" stroke-width="21" stroke-linecap="round">${ridges()}</g>
    <circle cx="600" cy="290" r="68" fill="${k}"/><path d="M572 330h56l34 160a12 12 0 0 1-12 14H550a12 12 0 0 1-12-14z" fill="${k}"/>`; }],
  'openid4vc-demo': ['#d9cdb8', () => { const k = '#2f2a22'; return `
    <g transform="translate(905 330) rotate(12)">
      <path d="M-150 -245H150V-40a40 40 0 0 0 0 80V245H-150V40a40 40 0 0 0 0-80z" fill="#c9744f"/>
      <path d="M-96 0H96" stroke="${k}" stroke-width="8" stroke-dasharray="2 22" stroke-linecap="round"/>
      <path d="M0-196l19 41 45 5-33 31 9 45-40-22-40 22 9-45-33-31 45-5z" fill="${k}"/>
      <g fill="${k}"><rect x="-92" y="62" width="184" height="20" rx="6"/><rect x="-92" y="100" width="120" height="20" rx="6"/></g>
      <g fill="${k}">${[10, 5, 16, 6, 10, 5, 14, 8, 5, 12].reduce((a, w) => [a[0] + `<rect x="${a[1]}" y="150" width="${w}" height="58"/>`, a[1] + w + 9], ['', -92])[0]}</g></g>
    <g transform="translate(430 318) rotate(-7)">
      <rect x="-345" y="-215" width="690" height="430" rx="40" fill="#fff"/>
      <rect x="-300" y="-168" width="156" height="186" rx="20" fill="${k}"/>
      <g fill="${k}"><rect x="-108" y="-168" width="400" height="46" rx="6"/><rect x="-108" y="-98" width="270" height="46" rx="6"/><rect x="-108" y="-28" width="336" height="46" rx="6"/></g>
      <rect x="-300" y="58" width="600" height="116" rx="58" fill="#4d6b57"/>
      <text x="-246" y="146" font-family="Display" font-weight="750" font-size="88" fill="#fff" letter-spacing="-2">18+</text>
      <circle cx="238" cy="116" r="42" fill="#fff"/>${check(234, 119, 20, '#4d6b57', 12)}</g>`; }],
  'tools-dpop': ['#1f5eff', () => { const k = '#071638'; return `<g transform="translate(37 12) scale(.92) rotate(-8 600 315)">
    <g fill="none" stroke="${k}" stroke-width="22"><rect x="404" y="282" width="112" height="66" rx="33"/><rect x="560" y="282" width="112" height="66" rx="33"/></g>
    <g stroke="${k}" stroke-width="24" stroke-linecap="round"><path d="M496 315h84M652 315h60"/></g>
    <circle cx="236" cy="315" r="190" fill="#fff"/><circle cx="236" cy="315" r="154" fill="none" stroke="#1f5eff" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round"/>
    ${text(236, 358, 124, k, 'JWT', 'text-anchor="middle"')}
    <circle cx="800" cy="315" r="96" fill="none" stroke="#ffd23f" stroke-width="50"/><path d="M910 290h270v128h-54v-62h-40v44h-52v-60H910z" fill="#ffd23f" stroke="#ffd23f" stroke-width="8" stroke-linejoin="round"/></g>`; }],
  'tools-rar': ['#ffb91f', () => { const k = '#1d1300'; return `
    <g transform="translate(850 318) rotate(9)">${receipt(400, 480, k)}${text(0, -122, 74, '#ffb91f', '450.00 €', 'text-anchor="middle"')}<path d="M-166-148H166" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
      ${bars([[-140, -50, 280], [-140, -10, 190]], '#6b5316')}<circle cx="40" cy="126" r="66" fill="#fff"/>${cross(40, 126, 24, k, 18)}</g>
    <g transform="translate(400 312) rotate(-6)">${receipt(470, 540, '#fff')}${text(0, -132, 116, k, '45.00 €', 'text-anchor="middle"')}
      ${bars([[-180, -66, 360], [-180, -22, 270], [-180, 22, 320]], k)}<circle cx="0" cy="150" r="78" fill="${k}"/>${check(-6, 154, 34, '#ffb91f', 20)}</g>`; }],
  'tools-opa': ['#0c7a4d', () => { const k = '#052a1a'; return `
    <rect y="548" width="1200" height="82" fill="${k}"/><path d="M40 590h1140" stroke="#0c7a4d" stroke-width="10" stroke-dasharray="60 44"/>
    <g transform="translate(212 300) rotate(-30)"><rect x="-120" y="-36" width="1240" height="72" rx="14" fill="#fff"/><g fill="#ff5a36">${[60, 220, 380, 540, 700].map((x) => `<path d="M${x}-36h76l-34 72h-76z"/>`).join('')}</g></g>
    <rect x="134" y="226" width="156" height="324" rx="26" fill="${k}"/><circle cx="212" cy="306" r="50" fill="#5df2a8"/>${check(208, 310, 22, k, 14)}${bars([[172, 400, 80], [172, 436, 80], [172, 472, 50]], '#0c7a4d')}
    <path d="M590 550V470c0-80 56-124 140-124s140 44 140 124v80z" fill="#fff"/><circle cx="730" cy="270" r="74" fill="#ffd9a8" stroke="#0c7a4d" stroke-width="12"/>
    <g transform="translate(946 408) rotate(8)">${receipt(170, 210, '#ffd23f')}${text(0, 6, 104, k, '€', 'text-anchor="middle"')}${bars([[-52, 40, 104]], k, 14)}</g>
    <circle cx="872" cy="440" r="30" fill="#ffd9a8" stroke="#0c7a4d" stroke-width="10"/>`; }],
  'tools-debugger': ['#f3efe6', () => { const k = '#15131a'; const c = ['#e0245e', '#7a2ff2', '#0787b8'];
    const rows = [['eyJhbGciOiJFUzI1NiIsInR', 0], ['5cCI6IkpXVCJ9.eyJzdWIiO', 0], ['iJsYXVyYSIsImF1ZCI6ImFw', 1], ['cCIsImV4cCI6MTc5ODEyNjA', 1], ['2Nn0.SflKxwRJSMeKKF2QT4', 1], ['fwpMeJf36POk6yJV_adQssw', 2]];
    return `${rows.map(([t, n], i) => { const [a, b] = t.split('.'); return code(-14, 88 + i * 104, 88, c[n], b === undefined ? a : `${a}<tspan fill="${k}">.</tspan><tspan fill="${c[n + 1]}">${b}</tspan>`); }).join('')}
    <path d="M826 440L1010 610" stroke="${k}" stroke-width="62" stroke-linecap="round"/><circle cx="670" cy="296" r="226" fill="#fff" stroke="${k}" stroke-width="28"/>
    ${text(670, 278, 118, k, 'Laura', 'text-anchor="middle"')}<rect x="546" y="326" width="248" height="82" rx="41" fill="#7a2ff2"/>${text(642, 384, 52, '#fff', 'valid', 'text-anchor="middle"')}${check(742, 370, 16, '#fff', 10)}`; }],
  'tools-metadata': ['#d9c2ff', () => { const k = '#1b0b38'; const v = '#7a2ff2'; return `
    <g transform="translate(420 312) rotate(-6)"><rect x="-330" y="-222" width="660" height="444" rx="18" fill="#fff"/><rect x="-300" y="-192" width="600" height="384" rx="8" fill="none" stroke="${v}" stroke-width="8"/>
      ${bars([[-190, -134, 380]], k, 40)}${bars([[-230, -56, 460], [-230, -16, 460], [-230, 24, 330]], '#c9b4ee')}
      <path d="M-196 96l-34 118 52-26 52 26-34-118z" fill="${k}"/><circle cx="-178" cy="96" r="64" fill="${v}"/>${check(-182, 99, 26, '#fff', 15)}${bars([[20, 128, 220]], k, 10)}</g>
    <g transform="translate(900 346) rotate(8)"><rect x="-190" y="-200" width="380" height="400" rx="30" fill="${k}"/><path d="M-166-96H166V152a24 24 0 0 1-24 24H-142a24 24 0 0 1-24-24z" fill="#fff"/><g stroke="#fff" stroke-width="20" stroke-linecap="round"><path d="M-90-228v62M90-228v62"/></g>
      ${Array.from({ length: 14 }, (_, i) => { const x = -120 + (i % 5) * 60; const y = -46 + Math.floor(i / 5) * 72; return i === 13 ? `<circle cx="${x}" cy="${y}" r="42" fill="#ff5a36"/><path d="M${x} ${y - 20}v20" stroke="#fff" stroke-width="12" stroke-linecap="round"/><circle cx="${x}" cy="${y + 20}" r="7" fill="#fff"/>` : `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="8" fill="#d9c2ff"/>`; }).join('')}</g>`; }],
  'tools-oauth-flow': ['#19c2b2', () => { const k = '#02201d'; return `
    <rect x="576" y="26" width="48" height="640" rx="24" fill="${k}"/>
    <path d="M520 74h470l80 72-80 72H520a16 16 0 0 1-16-16V90a16 16 0 0 1 16-16z" fill="#fff"/><path d="M680 246H210l-80 72 80 72h470a16 16 0 0 0 16-16V262a16 16 0 0 0-16-16z" fill="#ffe14d"/><path d="M520 418h400l80 72-80 72H520a16 16 0 0 1-16-16V434a16 16 0 0 1 16-16z" fill="#ff6a4b"/>
    <g fill="${k}"><rect x="560" y="102" width="124" height="88" rx="12"/><rect x="600" y="444" width="112" height="40" rx="8"/><rect x="600" y="496" width="112" height="40" rx="8"/><rect x="268" y="264" width="62" height="108" rx="12"/></g>
    <g fill="#fff"><circle cx="578" cy="118" r="5"/><circle cx="594" cy="118" r="5"/><circle cx="610" cy="118" r="5"/><rect x="572" y="132" width="100" height="46" rx="5"/></g><rect x="277" y="280" width="44" height="70" rx="4" fill="#ffe14d"/><g fill="#ff6a4b"><circle cx="620" cy="464" r="7"/><circle cx="620" cy="516" r="7"/></g>
    ${bars([[720, 122, 220], [720, 154, 150], [366, 296, 260], [366, 328, 170], [746, 466, 150], [746, 498, 100]], k)}`; }],
  'tools-okta-expression': ['#2b2f9e', () => { const a = '#ffd23f'; const b = '#8fe3ff'; const k = '#10124a'; return `
    <rect x="96" y="58" width="390" height="164" rx="34" fill="${a}"/>${text(291, 180, 116, k, 'Ana', 'text-anchor="middle"')}
    <rect x="598" y="58" width="506" height="164" rx="34" fill="${b}"/>${text(851, 180, 116, k, 'García', 'text-anchor="middle"')}
    <path d="M542 108v64M510 140h64" stroke="#fff" stroke-width="18" stroke-linecap="round"/>
    <g fill="none" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"><path d="M291 246c0 70-41 60-41 136m-34-34l34 34 34-34" stroke="${a}"/><path d="M851 246c0 70-26 60-26 136m-34-34l34 34 34-34" stroke="${b}"/></g>
    ${code(100, 540, 167, a, `ana<tspan fill="#fff">.</tspan><tspan fill="${b}">garcia</tspan>`)}`; }],
  'tools-am-script-migration': ['#ff9db5', () => { const k = '#2b0512'; const c = ['#fff', '#d4144f', k, '#ffe14d']; const from = [150, 240, 330, 420]; const to = [330, 150, 420, 240]; const w = [240, 180, 260, 150]; return `
    <rect x="64" y="66" width="420" height="498" rx="30" fill="none" stroke="${k}" stroke-width="14" stroke-dasharray="34 26" stroke-linecap="round"/><rect x="716" y="66" width="420" height="498" rx="30" fill="${k}"/>
    ${from.map((y, i) => { const n = i === 2 ? '#ff9db5' : c[i]; return `<path d="M${444 - w[i]} ${y}H444" stroke="${c[i]}" stroke-width="30" stroke-linecap="round"/><path d="M444 ${y}C600 ${y} 600 ${to[i]} 716 ${to[i]}" fill="none" stroke="${c[i]}" stroke-width="12"/><path d="M716 ${to[i]}H756" stroke="${n}" stroke-width="12"/><path d="M770 ${to[i]}h${w[i] + 40}" stroke="${n}" stroke-width="30" stroke-linecap="round"/>`; }).join('')}
    <path d="M124 500h150M770 500h230" stroke="#ff9db5" stroke-width="30" stroke-linecap="round" opacity=".6"/><path d="M124 500h150" stroke="${k}" stroke-width="30" stroke-linecap="round" opacity=".35"/>`; }],
  'tools-am-token-scripts': ['#7d1538', () => { const k = '#7d1538'; const y = '#ffcf5c'; return `
    <circle cx="420" cy="322" r="276" fill="${y}"/><circle cx="420" cy="322" r="236" fill="none" stroke="${k}" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round"/>
    ${code(188, 420, 290, k, '{')}${bars([[356, 212, 230], [356, 280, 160]], k, 34)}<path d="M373 365h118" stroke="#fff" stroke-width="34" stroke-linecap="round"/>
    <g transform="translate(514 368) rotate(-30)"><path d="M0 0L104-50V50z" fill="#ffe9c4"/><path d="M0 0L38-18V18z" fill="#2b0512"/><rect x="104" y="-50" width="470" height="100" fill="#ff6a8e"/><rect x="104" y="-17" width="470" height="34" fill="#ff9db5"/><rect x="574" y="-50" width="44" height="100" fill="#fff"/><path d="M618-50h40a30 30 0 0 1 30 30v40a30 30 0 0 1-30 30h-40z" fill="#2b0512"/></g>`; }],
  'tools-saviynt-username': ['#8fd0ff', () => { const k = '#04192b'; const badge = (x, r, name, ok) => `<g transform="translate(${x} ${ok ? 338 : 326}) rotate(${r})"><path d="M-26-460L0-176L26-460" fill="none" stroke="${ok ? '#ff5a36' : '#4f97cc'}" stroke-width="26"/>
      <rect x="-166" y="-206" width="332" height="436" rx="30" fill="${ok ? '#fff' : '#d3ecff'}" stroke="${k}" stroke-width="12"/><rect x="-44" y="-180" width="88" height="20" rx="10" fill="${k}"/>
      <circle cy="-66" r="48" fill="${ok ? '#ff5a36' : '#8fd0ff'}"/><path d="M-88 84c0-60 36-90 88-90s88 30 88 90z" fill="${ok ? '#ff5a36' : '#8fd0ff'}"/>
      <rect x="-136" y="116" width="272" height="78" rx="16" fill="${ok ? k : 'none'}" ${ok ? '' : `stroke="${k}" stroke-width="8"`}/>${code(0, 170, 46, ok ? '#fff' : k, name, 'text-anchor="middle"')}${ok ? '' : `<path d="M-116 156H116" stroke="#ff5a36" stroke-width="12" stroke-linecap="round"/>`}
      ${ok ? `<circle cx="150" cy="-186" r="56" fill="${k}"/>${check(146, -183, 24, '#fff', 14)}` : ''}</g>`;
    return badge(206, -4, 'agarcia', false) + badge(594, 2, 'agarcia1', false) + badge(976, -2, 'agarcia2', true); }],
  'tools-scim-lifecycle': ['#c2410c', () => { const k = '#2d0d00'; const body = 'M-150 330V214c0-92 60-144 150-144s150 52 150 144v116z'; const badge = (d) => `<circle cx="112" cy="-106" r="62" fill="${k}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`; return `
    <g transform="translate(214 312)"><circle cy="-44" r="88" fill="#fff"/><path d="${body}" fill="#fff"/>${badge('M112-136v60M82-106h60')}</g>
    <g transform="translate(600 312)"><circle cy="-44" r="88" fill="#ffc94d"/><path d="${body}" fill="#ffc94d"/><path d="M0 70c-90 0-150 52-150 144v116H0z" fill="#fff"/><path d="M0-132a88 88 0 0 0 0 176z" fill="#fff"/>${badge('M82-120h58m-18-18l18 18-18 18M142-88H84m18-18l-18 18 18 18')}</g>
    <g transform="translate(986 312)" ><g fill="none" stroke="#fff" stroke-width="12" stroke-dasharray="26 22" stroke-linecap="round" opacity=".75"><circle cy="-44" r="84"/><path d="${body}"/></g>${badge('M82-106h60')}</g>`; }],
};
