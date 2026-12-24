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
      'Design identity architectures for workforce and customer identity (CIAM), including the APIs, microservices and technical documentation around them.',
      'Provide technical leadership on identity projects and Keycloak managed services: architecture, integrations and technical changes.',
      'Implement authentication factors in Ping Identity SaaS, including passkeys (FIDO2 / WebAuthn) and multi-factor authentication (MFA).',
      'Act as the technical point of contact for clients, presenting solutions and explaining design decisions.',
      'Audit access management platforms (Okta, Ping Identity), identifying security risks and recommending improvements.',
      'Evaluate non-human identity (NHI) and access management platforms through hands-on testing and vendor comparison.',
      'Assess EUDI Wallet orchestration platforms and build verifiable credential pilots.',
      'Analyse client needs (AS-IS / TO-BE), benchmark IAM solutions and support the selection of the one to deploy.',
      'Build custom SPI authenticators and mappers for Keycloak / RHBK, and design ETLs to migrate users.',
      'Run deployments through GitLab CI/CD pipelines.',
      'Automated an internal process with Microsoft Power Automate and Copilot Studio.',
    ],
  },
  {
    company: 'KPMG',
    place: 'Barcelona',
    role: 'Technology Expert',
    start: '2023-11',
    end: '2025-11',
    points: [
      'Developed identity governance processes in Saviynt, including rules, workflows and custom SQL.',
      'Automated the identity lifecycle with Joiner, Mover, Leaver workflows and provisioning policies.',
      'Designed and implemented IAM strategies, integrating applications and APIs through OAuth 2.0, OpenID Connect, SAML and SCIM.',
      'Designed policy-based authorization architectures with XACML and PingAuthorize, including a demo for a banking client.',
      'Developed custom scripts and next-generation nodes in JavaScript for Ping Identity SaaS (formerly ForgeRock).',
      'Conducted security and maturity assessments of IAM environments, identifying risks and proposing improvements.',
      'Took part in decentralized identity pilots and resolved CIAM and PAM incidents.',
    ],
  },
  {
    company: 'KPMG',
    place: 'Barcelona',
    role: 'Technology Analyst',
    start: '2023-01',
    end: '2023-11',
    points: [
      'Contributed to Ping Identity (formerly ForgeRock) access management projects, both SaaS and self-managed.',
      'Implemented a Windows Hello rollout, Conditional Access policies and application integrations in Microsoft Entra ID.',
    ],
  },
  {
    company: 'Accenture',
    place: 'Barcelona',
    role: 'Security Delivery Analyst',
    start: '2022-09',
    end: '2023-01',
    points: [
      'Designed and implemented authentication and authorization solutions for enterprise and banking environments.',
      'Developed custom authentication nodes and scripts in Java, Groovy and JavaScript for the ForgeRock platform.',
      'Delivered a just-in-time (JIT) user migration built into the ForgeRock login flow.',
      'Secured APIs and microservices using OAuth 2.0 and OIDC, aligned with Zero Trust principles.',
    ],
  },
  {
    company: 'Accenture',
    place: 'Barcelona',
    role: 'Security Delivery Associate',
    start: '2021-06',
    end: '2022-09',
    points: [
      'Integrated applications with the self-managed ForgeRock platform (AM, IDM and DS) for authentication and single sign-on.',
      'Implemented authorization policies and developed authentication nodes.',
      'Provided technical support for the platform.',
    ],
  },
  {
    company: 'Accenture',
    place: 'Barcelona',
    role: 'Security Contractor',
    start: '2021-01',
    end: '2021-06',
    points: ['Internship supporting ForgeRock implementations based on identity and access management standards.'],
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

export const education: { title: string; school: string; years: string }[] = [
  {
    title: 'Higher education certificate in cross-platform application development (EQF 5)',
    school: 'Institut Pedralbes, Barcelona',
    years: '2019 – 2021',
  },
  {
    title: 'Vocational certificate in microcomputer systems and networks',
    school: 'ILERNA Online',
    years: '2017 – 2019',
  },
];

export const languages: { name: string; level: string }[] = [
  { name: 'Spanish', level: 'Native' },
  {
    name: 'English',
    level: 'B2, reading C1',
  },
];
