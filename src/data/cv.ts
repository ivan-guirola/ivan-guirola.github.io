export interface Job {
  company: string;
  place: string;
  role: string;
  start: string;
  end: string | null;
  points?: string[];
}

export const jobs: Job[] = [
  {
    company: 'KPMG',
    place: 'Barcelona',
    role: 'Senior Specialist',
    start: '2025-11',
    end: null,
    points: [
      'Design identity architectures for workforce and customer identity (CIAM).',
      'Provide technical leadership on identity projects and managed services.',
      'Present solutions and design decisions to clients.',
      'Evaluate and audit identity platforms, including Non-Human Identity (NHI) management.',
    ],
  },
  {
    company: 'KPMG',
    place: 'Remote',
    role: 'Technology Expert',
    start: '2023-11',
    end: '2025-10',
    points: [
      'Designed IAM strategies and integrated applications and APIs using OAuth 2.0, OIDC, SAML and SCIM.',
      'Automated the identity lifecycle with JML flows and provisioning policies.',
      'Developed custom scripts and nodes for Ping Identity, and identity governance processes in Saviynt.',
      'Conducted security and maturity assessments of IAM environments.',
      'Participated in Decentralized Identity pilot projects.',
    ],
  },
  {
    company: 'KPMG',
    place: 'Barcelona',
    role: 'Technology Analyst',
    start: '2023-01',
    end: '2023-11',
    points: [
      'Worked on access management projects with Ping Identity.',
      'Implemented Windows Hello and Conditional Access policies in Microsoft Entra ID.',
    ],
  },
  {
    company: 'Accenture',
    place: 'Barcelona',
    role: 'Security Delivery Analyst',
    start: '2022-09',
    end: '2023-01',
    points: [
      'Designed and implemented authentication and authorization solutions for enterprise environments.',
      'Developed custom nodes and scripts in Java, Groovy and JavaScript for the ForgeRock platform.',
      'Worked on user migration to the ForgeRock platform.',
      'Secured APIs and microservices using OAuth 2.0 and OIDC.',
    ],
  },
  {
    company: 'Accenture',
    place: 'Barcelona',
    role: 'Security Delivery Associate',
    start: '2021-06',
    end: '2022-09',
    points: [
      'Integrated applications with the ForgeRock platform (AM, IDM and DS).',
      'Developed authentication nodes, implemented authorization policies and supported the platform.',
    ],
  },
  {
    company: 'Accenture',
    place: 'Barcelona',
    role: 'Security Contractor',
    start: '2021-01',
    end: '2021-06',
    points: ['Internship in Identity & Access Management with the ForgeRock platform.'],
  },
  {
    company: 'Eject Computer Solucions Informàtiques',
    place: 'Esparreguera',
    role: 'IT Technician (internship)',
    start: '2019-03',
    end: '2019-06',
    points: ['Provided hardware support, server and network configuration, and technical consulting.'],
  },
];

export const skills: { group: string; items: string[] }[] = [
  {
    group: 'Identity platforms',
    items: [
      'Keycloak / RHBK',
      'Ping Identity (PingAM, PingIDM, PingDS and PingOne Advanced Identity Cloud, formerly ForgeRock)',
      'Okta',
      'Microsoft Entra ID',
      'Azure AD B2C',
      'Active Directory',
    ],
  },
  {
    group: 'IAM practice',
    items: [
      'Workforce and CIAM architecture',
      'SSO and federation',
      'MFA',
      'User migration',
      'Joiner, Mover, Leaver workflows',
      'Access management audits',
    ],
  },
  {
    group: 'Protocols and standards',
    items: [
      'OAuth 2.0 (PKCE, token rotation)',
      'OpenID Connect',
      'SAML 2.0',
      'SCIM 2.0',
      'LDAP',
      'FIDO2 / WebAuthn (passkeys)',
    ],
  },
  {
    group: 'Authorization',
    items: ['RBAC', 'ABAC', 'PBAC', 'XACML', 'PingAuthorize', 'PingAM policies', 'Open Policy Agent (OPA)'],
  },
  {
    group: 'Identity governance and PAM',
    items: ['Saviynt', 'CyberArk'],
  },
  {
    group: 'Digital identity',
    items: ['Verifiable credentials', 'EUDI Wallet', 'Non-human identity (NHI)'],
  },
  {
    group: 'Languages and tools',
    items: [
      'Java',
      'Groovy',
      'JavaScript',
      'SQL',
      'Git',
      'GitLab CI/CD',
      'Kubernetes (basic)',
      'Power Automate',
      'Copilot Studio',
    ],
  },
];

export const certifications: { name: string; issuer: string; logo?: string }[] = [
  { name: 'NHI Foundation Level', issuer: 'NHI Mgmt Group', logo: 'nhimg.png' },
  { name: 'ForgeRock Certified Access Management Specialist', issuer: 'ForgeRock (Ping Identity)', logo: 'forgerock.svg' },
  { name: 'Okta Certified Professional', issuer: 'Okta', logo: 'okta.svg' },
  { name: 'Ping Partner Technical Advocate', issuer: 'Ping Identity', logo: 'ping.svg' },
  { name: 'PingOne SSO Level I', issuer: 'Ping Identity', logo: 'ping.svg' },
  { name: 'Saviynt L100 and L200', issuer: 'Saviynt', logo: 'saviynt.svg' },
  { name: 'Microsoft Certified: Azure Fundamentals (AZ-900)', issuer: 'Microsoft', logo: 'microsoft.svg' },
  { name: 'CyberArk Access Certified Sales Professional', issuer: 'CyberArk', logo: 'cyberark.svg' },
  { name: 'First Certified in Ethical Hacking', issuer: 'Comunix' },
];

export const education: { title: string; school: string; years: string; grade?: string }[] = [
  {
    title: 'Higher education certificate in cross-platform application development (EQF 5)',
    school: 'Institut Pedralbes, Barcelona',
    years: '2019 – 2021',
    grade: '10',
  },
  {
    title: 'Vocational certificate in microcomputer systems and networks',
    school: 'ILERNA Online',
    years: '2017 – 2019',
    grade: '8.82',
  },
];

export const languages: { name: string; level: string }[] = [
  { name: 'Spanish', level: 'Native' },
  {
    name: 'English',
    level: 'B2, reading C1',
  },
];
