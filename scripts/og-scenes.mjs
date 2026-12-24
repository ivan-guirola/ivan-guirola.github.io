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

export const scenes = {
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
  'openid4vc-demo': ['#d91f86', () => { const k = '#2e0419'; return `
    <g transform="translate(905 330) rotate(12)">
      <path d="M-150 -245H150V-40a40 40 0 0 0 0 80V245H-150V40a40 40 0 0 0 0-80z" fill="#ffd23f"/>
      <path d="M-96 0H96" stroke="${k}" stroke-width="8" stroke-dasharray="2 22" stroke-linecap="round"/>
      <path d="M0-196l19 41 45 5-33 31 9 45-40-22-40 22 9-45-33-31 45-5z" fill="${k}"/>
      <g fill="${k}"><rect x="-92" y="62" width="184" height="20" rx="6"/><rect x="-92" y="100" width="120" height="20" rx="6"/></g>
      <g fill="${k}">${[10, 5, 16, 6, 10, 5, 14, 8, 5, 12].reduce((a, w) => [a[0] + `<rect x="${a[1]}" y="150" width="${w}" height="58"/>`, a[1] + w + 9], ['', -92])[0]}</g></g>
    <g transform="translate(430 318) rotate(-7)">
      <rect x="-345" y="-215" width="690" height="430" rx="40" fill="#fff"/>
      <rect x="-300" y="-168" width="156" height="186" rx="20" fill="${k}"/>
      <g fill="${k}"><rect x="-108" y="-168" width="400" height="46" rx="6"/><rect x="-108" y="-98" width="270" height="46" rx="6"/><rect x="-108" y="-28" width="336" height="46" rx="6"/></g>
      <rect x="-300" y="58" width="600" height="116" rx="58" fill="#d91f86"/>
      <text x="-246" y="146" font-family="Display" font-weight="750" font-size="88" fill="#fff" letter-spacing="-2">18+</text>
      <circle cx="238" cy="116" r="42" fill="#fff"/>${check(234, 119, 20, '#d91f86', 12)}</g>`; }],
};
