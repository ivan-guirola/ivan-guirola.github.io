import type { Attack, Lane, Method } from './attacks';

export const LANES: Record<Lane, string> = { victim: 'Laura', attacker: 'Attacker', service: 'Real sign-in page' };

export const METHOD_LABELS: Record<Method, string> = {
  password: 'Password only',
  questions: 'Password + security questions',
  sms: 'Password + SMS code',
  totp: 'Password + app code',
  push: 'Password + push',
  number: 'Password + push with number',
  backup: 'Passkey, SMS as backup',
  passkey: 'Passkey',
};

export const ATTACK_LABELS: Record<Attack, string> = {
  reuse: 'Reused password',
  aitm: 'Phishing with a proxy',
  fatigue: 'MFA fatigue',
  simswap: 'SIM swapping',
  devicecode: 'Device code phishing',
  consent: 'Illicit consent',
  cookie: 'Session cookie theft',
  qr: 'QR code phishing',
};

export const ATTACK_SUMMARIES: Record<Attack, string> = {
  reuse: 'Laura uses the same password on a site that was breached. The attacker buys the list and tries it on Contoso.',
  aitm: 'A link in an email opens a copy of the Contoso sign-in page. The copy passes everything to the real page as Laura types it.',
  fatigue: 'The attacker already has Laura’s password and keeps signing in, so Laura’s phone keeps asking her to approve.',
  simswap: 'The attacker convinces Laura’s mobile carrier to move her number to a new SIM card.',
  devicecode: 'The attacker starts a sign-in meant for a TV or a terminal, and asks Laura to enter its code on the identity provider’s real device login page.',
  consent: 'An email invites Laura to try an app that asks for permission to read her mail and files.',
  cookie: 'Malware on Laura’s computer copies the browser’s session cookie after she has signed in.',
  qr: 'A QR code in an email or on a poster opens a copy of the sign-in page on Laura’s phone, away from the company’s filters.',
};

export const STEPS: Record<string, string> = {
  securityQuestion: 'Asks “What was the name of your first school?”',
  looksUpAnswers: 'Finds the answers on Laura’s social media and in old breaches',
  answersQuestions: 'Types the answers',
  typesAnswers: 'Types her answers into the copy',
  relaysAnswers: 'Passes the answers on',
  hidesPasskey: 'Says passkeys are not available on this device: “use your password and SMS code”',
  choosesBackup: 'Picks “Sign in another way”: SMS',
  buysPasswords: 'Buys a list of leaked emails and passwords',
  triesPassword: 'Signs in with Laura’s password',
  noPassword: 'This account has no password to try',
  signedIn: 'Signed in',
  asksSecondFactor: 'Asks for the second factor',
  unexpectedPush: 'Sends an approval request Laura did not expect, and she denies it',
  cannotAnswer: 'Cannot get past the second factor',
  emailLure: '“Your password expires today”, with a link',
  qrLure: '“Scan to keep access to your account”',
  opensFake: 'Opens the link: a perfect copy of the page',
  scansQr: 'Scans it with her phone',
  proxiesPage: 'Shows Laura the real page, passing everything through',
  typesPassword: 'Types her password into the copy',
  relaysPassword: 'Passes the password on',
  smsSent: 'Sends a code by SMS',
  typesSms: 'Types the SMS code into the copy',
  typesTotp: 'Types the code from her authenticator app into the copy',
  relaysCode: 'Passes the code on before it expires',
  pushSent: 'Sends an approval request to her phone',
  approvesPush: 'Approves it: she did start a sign-in',
  numberShown: 'Shows a number to type in the app',
  numberRelayed: 'Shows the same number on the copy',
  typesNumber: 'Types the number in her app',
  cookieToAttacker: 'Hands the session cookie to the copy, which keeps it and lets Laura in as if nothing happened',
  passkeyAsked: 'Asks for her passkey',
  passkeyRefuses: 'Her device finds no passkey for this address and does not sign',
  hasPassword: 'Already has Laura’s password',
  pushStorm: 'Sends approval request after approval request, at night',
  fakeHelpdesk: 'Calls as the help desk: “approve it and it will stop”',
  approvesToStop: 'Approves one to make it stop',
  noNumber: 'Has no number to type: she did not start any sign-in',
  callsCarrier: 'Calls Laura’s carrier pretending to be her',
  getsSim: 'Gets a new SIM with Laura’s number',
  smsToAttacker: 'Sends the code by SMS, to the attacker’s new SIM',
  triesNewPhone: 'Tries to sign in from the phone with Laura’s number',
  phoneNotEnough: 'The number alone is not enough: the app or the passkey stays on Laura’s phone',
  startsDeviceCode: 'Starts a sign-in “for a device” and gets a code',
  sendsCode: '“Enter this code to join the meeting”',
  entersCode: 'Enters the code on the real device login page',
  signsInReal: 'Signs in on the real page, second factor and all',
  signsInPasskey: 'Signs in on the real page with her passkey',
  tokensToAttacker: 'Gives the tokens to whoever started the sign-in: the attacker',
  appLure: '“Try this assistant for your inbox”',
  consentScreen: 'Shows the real consent screen: read your mail, read your files, keep access when you are not there (offline_access)',
  accepts: 'Accepts',
  appGetsToken: 'Gives the app an access token and a refresh token',
  malware: 'An infected download installs an infostealer',
  sessionCookie: 'Gives her browser a session cookie',
  cookieStolen: 'The malware copies the cookie to the attacker',
  replaysCookie: 'Uses the cookie from another computer: no password, no MFA',
};

export const BECAUSE: Record<string, string> = {
  questionsPublic: 'Security questions are a second password anyone can look up: the answers are on social media, in public records or in old breaches. NIST SP 800-63B no longer allows them.',
  questionsRelay: 'Answers are typed into the copy like any other password.',
  downgrade: 'A passkey only protects the account if it is the only way in. The copy hides it and asks for the weaker backup.',
  simBackup: 'The attacker only needs the weakest way in, and the backup is an SMS.',
  passwordAlone: 'A password is the only thing standing between the attacker and the account.',
  passkeyNoPassword: 'With a passkey there is no password to leak, reuse or type.',
  reuseMfa: 'The leaked password is not enough: the attacker does not have Laura’s phone.',
  relayCode:
    'Codes and approvals show that Laura has her phone. They say nothing about which page she is on, so the copy relays them in real time.',
  relayNumber:
    'Number matching stops approvals Laura never asked for. Here she did start a sign-in, on the copy, and the copy shows her the real number.',
  passkeyOrigin: 'A passkey is tied to the real address. On the copy there is nothing to sign, so nothing to relay.',
  fatiguePush:
    'A plain approve button can be pressed by mistake, or just to make the requests stop.',
  fatigueNumber: 'Laura cannot approve by accident: the number she needs is on a screen she never saw. It does not stop an attacker who calls her and reads the number out.',
  fatigueCode: 'The code never reaches the attacker unless Laura reads it out, which is exactly what the next phone call will ask her to do.',
  simSms: 'An SMS goes to whoever holds the number, and numbers can be moved.',
  simApp:
    'The authenticator app lives on Laura’s phone, and moving her number does not move it.',
  simPasskey:
    'The passkey lives on Laura’s phone, and moving her number does not move it.',
  devicecode: 'Laura signs in on the real page, so any method works. The tokens go to the device that asked for them: the attacker’s.',
  consent: 'Nothing is stolen: Laura granted the app delegated permissions on the real consent screen. Its refresh token can outlive a password reset; revoking the grant is what ends it.',
  cookie:
    'MFA protects the sign-in. The session cookie issued afterwards works for whoever holds it.',
};

export const DEFENCES: Record<Attack, string> = {
  reuse:
    'Any second factor, or a passkey. Check new and existing passwords against lists of breached passwords, as NIST SP 800-63B requires, and detect credential stuffing: many failed sign-ins for many accounts from rotating IP addresses.',
  aitm:
    'Authenticators bound to the site’s origin, so a copy of the page cannot use them: passkeys or FIDO2 security keys, or certificate-based authentication such as smart cards. Remove the weaker methods for those users, or the proxy will simply ask for one of them instead.',
  fatigue:
    'Number matching or a code shown on the sign-in screen, a limit on approval requests per minute with a temporary lock, the application, location and IP address shown in each request, and a “this wasn’t me” button that blocks the attempt and alerts the security team.',
  simswap:
    'Do not use SMS or voice calls as a factor: NIST SP 800-63B classes them as restricted. Use an authenticator app or a passkey, and ask the carrier for a PIN before the number can be moved.',
  devicecode:
    'In the device authorization grant (RFC 8628) nothing ties the screen that shows the code to the person who types it. Turn the grant off for every client that does not need it. Where it is needed, accept it only from known device clients and require the device that receives the tokens to be managed, so tokens issued to the attacker’s laptop are refused. Keep codes valid for a few minutes, and show on the code page which application is asking and from where, with a warning to continue only if that device is in front of you. The IETF guidance on cross-device flows also suggests checking that the device and the person are in the same place. Alert on every device code sign-in.',
  consent:
    'The consent screen is real, so the defence is deciding which permissions a user may grant. openid, profile and email are low risk; mail, files and offline_access let an application read data and keep a refresh token for months. Let users consent only to verified publishers and low-risk scopes, send the rest to an administrator, and never allow application permissions, such as access to every mailbox, without review. Watch for new grants with high-risk scopes. When you find a bad one, revoke the grant and its refresh tokens: in many identity providers a password reset leaves the refresh tokens of web applications working.',
  cookie:
    'Bind the session to the device, so a copied cookie is useless anywhere else: Device Bound Session Credentials (DBSC) for browser sessions, DPoP or mutual TLS for tokens. Keep sessions short, re-evaluate risk during the session and revoke it through shared signals (OpenID CAEP), and protect computers against infostealers.',
  qr: 'The same as for phishing with a proxy: authenticators bound to the origin, such as passkeys. Mail filters that decode QR codes and treat them as links close the gap on managed phones.',
};

export const NO_METHOD = 'No sign-in method stops this attack. What does';
