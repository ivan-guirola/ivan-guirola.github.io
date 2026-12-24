const mono = 'font-family="Mono" font-weight="600"';

const person = (x, y, fill, ink) =>
  `<g transform="translate(${x} ${y})"><circle cy="-34" r="26" fill="${fill}" stroke="${ink}" stroke-width="10"/><path d="M-50 52c0-34 22-52 50-52s50 18 50 52z" fill="${fill}" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/></g>`;
const check = (x, y, size, color, width = 14) =>
  `<path d="M${x - size} ${y}l${size * 0.7} ${size * 0.7} ${size * 1.3}-${size * 1.4}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const looks = {
  'tools-journey': {
    bg: '#ff6b4a',
    ink: '#1c0b06',
    art: `<g fill="none" stroke="#1c0b06" stroke-width="12"><path d="M60 220h70M250 200c60 0 40-100 90-100M250 240c60 0 40 100 90 100"/></g>
      <circle cx="42" cy="220" r="26" fill="#1c0b06"/>
      <rect x="120" y="150" width="140" height="140" rx="26" fill="#fff" stroke="#1c0b06" stroke-width="12"/>
      <path d="M155 200h70M155 240h42" stroke="#1c0b06" stroke-width="12" stroke-linecap="round"/>
      <circle cx="370" cy="100" r="58" fill="#1c0b06"/>${check(372, 100, 24, '#fff')}
      <circle cx="370" cy="340" r="58" fill="#fff" stroke="#1c0b06" stroke-width="12"/><path d="M350 320l40 40m0-40l-40 40" stroke="#1c0b06" stroke-width="14" stroke-linecap="round"/>`,
  },
  'tools-passkeys': {
    bg: '#c9f24d',
    ink: '#131a02',
    art: `<path d="M196 262h48v158l-24 20-24-20v-22l22-16-22-18z" fill="#131a02"/>
      <circle cx="220" cy="146" r="136" fill="#131a02"/>
      <g fill="none" stroke="#c9f24d" stroke-width="13" stroke-linecap="round"><path d="M130 176a96 96 0 1 1 180 0M160 214c-6-22-6-40-6-62a66 66 0 0 1 132 0c0 26-2 44-8 66M194 236c-6-28-8-54-8-82a34 34 0 0 1 68 0c0 32-2 58-10 86M220 150c0 34 0 62-2 94"/></g>`,
  },
  'tools-dpop': {
    bg: '#1f5eff',
    ink: '#ffffff',
    art: `<rect x="20" y="70" width="330" height="220" rx="30" fill="#fff"/>
      <path d="M62 130h170M62 176h230M62 222h120" stroke="#1f5eff" stroke-width="16" stroke-linecap="round"/>
      <path d="M262 260v-34a56 56 0 0 1 112 0v34" fill="none" stroke="#071638" stroke-width="24"/>
      <rect x="226" y="254" width="184" height="146" rx="26" fill="#071638"/><circle cx="318" cy="314" r="18" fill="#fff"/><path d="M318 318v38" stroke="#fff" stroke-width="16" stroke-linecap="round"/>`,
  },
  'tools-rar': {
    bg: '#ffb91f',
    ink: '#1d1300',
    art: `<path d="M70 20h300v370l-37-26-38 26-37-26-38 26-38-26-37 26-38-26-37 26z" fill="#fff" stroke="#1d1300" stroke-width="12" stroke-linejoin="round"/>
      <text x="220" y="112" ${mono} font-size="56" text-anchor="middle" fill="#1d1300">45.00 €</text>
      ${[170, 232, 294].map((y) => `<rect x="108" y="${y - 20}" width="40" height="40" rx="9" fill="#1d1300"/>${check(130, y, 11, '#ffb91f', 8)}<path d="M174 ${y}h${y === 232 ? 110 : 152}" stroke="#1d1300" stroke-width="14" stroke-linecap="round"/>`).join('')}`,
  },
  'tools-opa': {
    bg: '#0c7a4d',
    ink: '#ffffff',
    art: `<rect x="20" y="60" width="400" height="140" rx="70" fill="#fff"/><circle cx="92" cy="130" r="46" fill="#0c7a4d"/>${check(94, 130, 20, '#fff', 12)}
      <text x="162" y="150" ${mono} font-size="60" fill="#052a1a">allow</text>
      <rect x="26" y="246" width="388" height="128" rx="64" fill="none" stroke="#fff" stroke-width="12"/><path d="M76 294l32 32m0-32l-32 32" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
      <text x="162" y="330" ${mono} font-size="60" fill="#fff">deny</text>`,
  },
  'tools-debugger': {
    bg: '#f3efe6',
    ink: '#15131a',
    art: `<g ${mono} font-size="62"><text x="10" y="90" fill="#e0245e">eyJhbGci</text><text x="10" y="168" fill="#e0245e">OiJF<tspan fill="#15131a">.</tspan><tspan fill="#7a2ff2">eyJ</tspan></text><text x="10" y="246" fill="#7a2ff2">zdWIiOiJ</text><text x="10" y="324" fill="#7a2ff2">h<tspan fill="#15131a">.</tspan><tspan fill="#0787b8">SflKxw</tspan></text><text x="10" y="402" fill="#0787b8">RJSMeKKF</text></g>`,
  },
  'tools-metadata': {
    bg: '#d9c2ff',
    ink: '#1b0b38',
    art: `<path d="M60 20h230l90 90v280H60z" fill="#fff" stroke="#1b0b38" stroke-width="12" stroke-linejoin="round"/><path d="M290 20v90h90" fill="#d9c2ff" stroke="#1b0b38" stroke-width="12" stroke-linejoin="round"/>
      <path d="M108 130h110M108 184h210M108 238h120" stroke="#1b0b38" stroke-width="14" stroke-linecap="round"/>
      <path d="M262 350l-22 84 58-30 58 30-22-84z" fill="#1b0b38"/><circle cx="298" cy="310" r="66" fill="#7a2ff2" stroke="#1b0b38" stroke-width="12"/>${check(300, 310, 26, '#fff')}`,
  },
  'tools-oauth-flow': {
    bg: '#19c2b2',
    ink: '#02201d',
    art: `<path d="M70 110v310M220 110v310M370 110v310" stroke="#02201d" stroke-width="10" stroke-dasharray="4 20" stroke-linecap="round"/>
      <rect x="20" y="20" width="100" height="84" rx="20" fill="#fff"/><rect x="170" y="20" width="100" height="84" rx="20" fill="#02201d"/><rect x="320" y="20" width="100" height="84" rx="20" fill="#fff"/>
      <g fill="none" stroke="#02201d" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M80 170h122m-24-24l24 24-24 24"/><path d="M360 330H88m24-24l-24 24 24 24"/></g><g fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M230 250h122m-24-24l24 24-24 24"/></g>`,
  },
  'tools-okta-expression': {
    bg: '#2b2f9e',
    ink: '#ffffff',
    art: `<text x="0" y="140" ${mono} font-size="82" fill="#aeb6ff">f(<tspan fill="#fff">user</tspan>)</text>
      <path d="M60 190v74m-26-26l26 26 26-26" fill="none" stroke="#aeb6ff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="0" y="300" width="420" height="110" rx="24" fill="#fff"/><text x="210" y="373" ${mono} font-size="50" text-anchor="middle" fill="#2b2f9e">"ana.garcia"</text>`,
  },
  'tools-am-script-migration': {
    bg: '#ff9db5',
    ink: '#2b0512',
    art: `<rect x="16" y="30" width="210" height="260" rx="24" fill="none" stroke="#2b0512" stroke-width="12" stroke-dasharray="26 20"/><path d="M60 100h110M60 150h70M60 200h100" stroke="#2b0512" stroke-width="14" stroke-linecap="round" opacity=".55"/>
      <rect x="200" y="130" width="220" height="280" rx="24" fill="#2b0512"/><path d="M246 206h120M270 258h110M270 310h70M246 362h90" stroke="#ff9db5" stroke-width="14" stroke-linecap="round"/>
      <path d="M60 340c10 50 50 62 104 60m-26-28l28 28-28 26" fill="none" stroke="#2b0512" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'tools-am-token-scripts': {
    bg: '#7d1538',
    ink: '#ffffff',
    art: `<circle cx="220" cy="220" r="196" fill="#ffcf5c"/><circle cx="220" cy="220" r="156" fill="none" stroke="#7d1538" stroke-width="10" stroke-dasharray="6 18" stroke-linecap="round"/>
      <path d="M156 158l-62 62 62 62M284 158l62 62-62 62M246 136l-52 168" fill="none" stroke="#7d1538" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'tools-saviynt-username': {
    bg: '#8fd0ff',
    ink: '#04192b',
    art: `<path d="M220 0v70" stroke="#04192b" stroke-width="26"/><rect x="50" y="60" width="340" height="350" rx="34" fill="#fff" stroke="#04192b" stroke-width="12"/><rect x="180" y="84" width="80" height="18" rx="9" fill="#04192b"/>
      ${person(220, 220, '#8fd0ff', '#04192b')}
      <rect x="82" y="306" width="276" height="72" rx="16" fill="#04192b"/><text x="220" y="356" ${mono} font-size="42" text-anchor="middle" fill="#8fd0ff">agarcia2</text>`,
  },
  'tools-scim-lifecycle': {
    bg: '#c2410c',
    ink: '#ffffff',
    art: `${person(80, 200, '#fff', '#2d0d00')}${person(220, 200, '#fff', '#2d0d00')}<g opacity=".5">${person(360, 200, '#c2410c', '#2d0d00')}</g>
      <g stroke-linecap="round" stroke-linejoin="round" stroke-width="13" fill="none"><circle cx="80" cy="330" r="42" fill="#2d0d00"/><path d="M80 312v36M62 330h36" stroke="#fff"/><circle cx="220" cy="330" r="42" fill="#2d0d00"/><path d="M202 330h36m-14-14l14 14-14 14" stroke="#fff"/><circle cx="360" cy="330" r="42" fill="#2d0d00"/><path d="M342 330h36" stroke="#fff"/></g>`,
  },
};

looks['openid4vc-demo'] = {
  bg: '#d91f86',
  ink: '#ffffff',
  art: `<rect x="10" y="60" width="420" height="320" rx="36" fill="#fff"/><rect x="44" y="98" width="96" height="112" rx="18" fill="#2e0419"/><circle cx="92" cy="140" r="20" fill="#fff"/><path d="M58 210c0-26 14-40 34-40s34 14 34 40z" fill="#fff"/>
    <g fill="#2e0419"><rect x="168" y="104" width="220" height="38" rx="8"/><rect x="168" y="164" width="150" height="38" rx="8"/></g>
    <rect x="44" y="246" width="352" height="96" rx="22" fill="#d91f86"/><text x="76" y="313" ${mono} font-size="54" fill="#fff">over 18</text>${check(354, 294, 20, '#fff', 13)}`,
};

const tiles = Object.values(looks).slice(0, 12);
looks.projects = {
  bg: '#07090f',
  ink: '#eef0f7',
  art: tiles.map(({ bg }, i) => `<rect x="${(i % 3) * 150}" y="${Math.floor(i / 3) * 112}" width="136" height="98" rx="18" fill="${bg}"/>`).join(''),
};
