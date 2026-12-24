export type Lang = 'pt' | 'en';
/** Texto nas duas línguas: [português, inglês] */
export type L = [string, string];

export const nav: { id: string; label: L }[] = [
  { id: 'sobre', label: ['Sobre', 'About'] },
  { id: 'tecnologias', label: ['Tecnologias', 'Stack'] },
  { id: 'projetos', label: ['Projetos', 'Projects'] },
  { id: 'trajetoria', label: ['Trajetória', 'Journey'] },
  { id: 'contato', label: ['Contato', 'Contact'] },
];

export const contact = {
  email: 'lucasfariasleandro@gmail.com',
  github: 'https://github.com/olucasfl',
  linkedin: 'https://linkedin.com/in/lucas-farias-18950a2b0',
};

/** A partir desta data o texto passa a dizer que já é júnior. */
export const juniorSince = new Date(2027, 0, 5);

export type Group = 'personal' | 'college' | 'unimed';
export interface Project {
  id: string;
  group: Group;
  name: L;
  kicker: L;
  text: L;
  points: L[];
  stack: string[];
  image?: string;
  gallery?: string[];
  logo?: string; // brasão ou marca do cliente, ao lado do nome
  links: { label: L; url: string }[];
}

const live: L = ['Ver ao vivo', 'Live demo'];
const code: L = ['Código', 'Code'];
const gh = 'https://github.com/olucasfl/';

export const projects: Project[] = [
  {
    id: 'oratio', group: 'personal', name: ['Oratio', 'Oratio'],
    kicker: ['App católico · 100+ usuários', 'Catholic app · 100+ users'],
    text: [
      'Liturgia diária, orações, terço guiado, Bíblia, Catecismo e o VoxAI, um assistente de IA. Instalável no celular.',
      'Daily liturgy, prayers, a guided rosary, Bible, Catechism and VoxAI, an AI assistant. Installable on your phone.',
    ],
    points: [
      ['Base inicial feita sozinho, do banco ao deploy', 'Initial foundation built solo, from database to deploy'],
      ['API em NestJS com Clean Architecture', 'NestJS API following Clean Architecture'],
      ['Assistente de IA com estilos de resposta configuráveis', 'AI assistant with configurable answer styles'],
    ],
    stack: ['React', 'TypeScript', 'NestJS', 'PostgreSQL', 'PWA'],
    image: '/projects/oratio/slide1.webp',
    gallery: ['slide1', 'slide2', 'slide3'].map((n) => `/projects/oratio/${n}.webp`),
    links: [
      { label: live, url: 'https://oratio-phi.vercel.app/' },
    ],
  },
  {
    id: 'weekly', group: 'personal', name: ['Weekly', 'Weekly'],
    kicker: ['Agenda pessoal · feito sozinho', 'Personal planner · built solo'],
    text: [
      'Um planejador semanal com várias ferramentas do dia a dia, com conta própria e dados sincronizados na nuvem.',
      'A weekly planner with everyday tools, user accounts and data synced to the cloud.',
    ],
    points: [
      ['Cadastro e login completos', 'Full sign up and sign in'],
      ['Instalável como app', 'Installable as an app'],
      ['Tipos compartilhados entre front e API', 'Types shared between web and API'],
    ],
    stack: ['React', 'Fastify', 'TypeScript', 'PWA'],
    image: '/projects/weekly/login.webp',
    gallery: ['login', 'slide1', 'slide2'].map((n) => `/projects/weekly/${n}.webp`),
    links: [{ label: live, url: 'https://weekly-mu-one.vercel.app/' }, { label: code, url: gh + 'weekly' }],
  },
  {
    id: 'pulse', group: 'personal', name: ['Pulse', 'Pulse'],
    kicker: ['Portal personalizado · feito sozinho', 'Personalized portal · built solo'],
    text: [
      'Vídeos, podcasts e notícias num briefing diário, ajustado ao seu perfil a partir de perguntas iniciais.',
      'Videos, podcasts and news in a daily briefing, tuned to your profile from a few starting questions.',
    ],
    points: [
      ['Fontes públicas reunidas em um só lugar', 'Public sources gathered in one place'],
      ['Ranking pessoal do conteúdo', 'Personal content ranking'],
      ['Servidor MCP para conectar com IA', 'MCP server to plug into AI tools'],
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'MCP'],
    image: '/projects/pulse/login.webp',
    gallery: ['login', 'slide1', 'slide2'].map((n) => `/projects/pulse/${n}.webp`),
    links: [{ label: live, url: 'https://pulse-delta-liart-61.vercel.app/' }, { label: code, url: gh + 'pulse' }],
  },
  {
    id: 'nocap', group: 'personal', name: ['NoCap', 'NoCap'],
    kicker: ['Jogos multiplayer · feito sozinho', 'Multiplayer games · built solo'],
    text: [
      'Um app de jogos para jogar com a galera: salas por código, desafios diários, ranking e jogos em 3D.',
      'A games app to play with friends: rooms by code, daily challenges, rankings and 3D games.',
    ],
    points: [
      ['Salas multiplayer com código de 4 letras', 'Multiplayer rooms with a 4-letter code'],
      ['Desafios diários com ranking', 'Daily challenges with leaderboards'],
      ['Monorepo com front, API e pacotes compartilhados', 'Monorepo with web, API and shared packages'],
    ],
    stack: ['React', 'NestJS', 'Supabase', 'Turborepo'],
    image: '/projects/nocap/slide1.webp',
    gallery: ['slide1', 'slide2', 'slide3', 'slide4'].map((n) => `/projects/nocap/${n}.webp`),
    links: [{ label: live, url: 'https://nocap-app-roan.vercel.app/' }, { label: code, url: gh + 'nocap-app' }],
  },
  {
    id: 'pmpb', logo: '/projects/pmpb.webp', group: 'college', name: ['Gestão de abrigos', 'Shelter management'],
    kicker: ['Fábrica de Software UNIPÊ · Polícia Militar da PB · 2025', 'UNIPÊ Software Factory · Paraíba Military Police · 2025'],
    text: ['Sistema de gestão de abrigos para a Polícia Militar da Paraíba, entregue para uso.', 'Shelter management system for the Paraíba Military Police, delivered for use.'],
    points: [
      ['Idealizei o sistema e liderei a equipe no back-end', 'Conceived the system and led the back-end work'],
      ['Escrevi boa parte do back-end, em dupla', 'Wrote much of the back-end, paired with another developer'],
      ['Apoiei front-end e banco de dados e apresentei à polícia', 'Supported front-end and database, and presented to the police'],
    ],
    stack: ['Python', 'Django'],
    links: [{ label: ['Ver a apresentação', 'See the presentation'], url: 'https://www.linkedin.com/feed/update/urn:li:activity:7409188815661125632/' }],
  },
  {
    id: 'colabora', group: 'unimed', name: ['Colabora', 'Colabora'],
    kicker: ['2.000+ colaboradores', '2,000+ employees'],
    text: ['Colaboradores fazem check-ins no app e são acompanhados por profissionais de saúde.', 'Employees check in on the app and are followed by health professionals.'],
    points: [
      ['Desenvolvimento da API em Java com Spring Boot', 'Built the API in Java with Spring Boot'],
      ['Testes unitários', 'Unit tests'],
      ['Consumo de diferentes bancos de dados na mesma aplicação', 'Consumed several databases within one application'],
    ],
    stack: ['Java', 'Spring Boot'],
    links: [],
  },
  {
    id: 'integra', group: 'unimed', name: ['Integra Unimed JP', 'Integra Unimed JP'],
    kicker: ['Feito sozinho, ponta a ponta', 'Built solo, end to end'],
    text: ['Unifiquei sistemas antigos e separados em uma plataforma só.', 'Unified old, separate systems into a single platform.'],
    points: [
      ['Menos telas para tarefas parecidas', 'Fewer screens for similar tasks'],
      ['Front-end em React e back-end em Spring Boot', 'React front-end and Spring Boot back-end'],
      ['Entregue e em uso', 'Delivered and in use'],
    ],
    stack: ['React', 'Spring Boot', 'PostgreSQL', 'Oracle'],
    links: [],
  },
];

export type Area = 'back' | 'front' | 'data' | 'ops' | 'study';
export const areas: { id: Area | 'all'; label: L }[] = [
  { id: 'all', label: ['Tudo', 'All'] },
  { id: 'back', label: ['Back-end', 'Back-end'] },
  { id: 'front', label: ['Front-end', 'Front-end'] },
  { id: 'data', label: ['Dados', 'Data'] },
  { id: 'ops', label: ['DevOps e testes', 'DevOps & testing'] },
  { id: 'study', label: ['Estudando', 'Learning'] },
];

export const skills: { name: string; icon: string; area: Area }[] = [
  { name: 'Java', icon: 'java/java-original', area: 'back' },
  { name: 'Spring Boot', icon: 'spring/spring-original', area: 'back' },
  { name: 'TypeScript', icon: 'typescript/typescript-original', area: 'back' },
  { name: 'NestJS', icon: 'nestjs/nestjs-original', area: 'back' },
  { name: 'Python', icon: 'python/python-original', area: 'back' },
  { name: 'Django', icon: 'django/django-plain', area: 'back' },
  { name: 'React', icon: 'react/react-original', area: 'front' },
  { name: 'JavaScript', icon: 'javascript/javascript-original', area: 'front' },
  { name: 'Vite', icon: 'vitejs/vitejs-original', area: 'front' },
  { name: 'PostgreSQL', icon: 'postgresql/postgresql-original', area: 'data' },
  { name: 'Oracle SQL', icon: 'oracle/oracle-original', area: 'data' },
  { name: 'Supabase', icon: 'supabase/supabase-original', area: 'data' },
  { name: 'Docker', icon: 'docker/docker-original', area: 'ops' },
  { name: 'Git', icon: 'git/git-original', area: 'ops' },
  { name: 'JUnit 5', icon: 'junit/junit-original', area: 'ops' },
  { name: 'Vercel', icon: 'vercel/vercel-original', area: 'ops' },
  { name: 'AWS', icon: 'amazonwebservices/amazonwebservices-original', area: 'study' },
  { name: 'Kubernetes', icon: 'kubernetes/kubernetes-original', area: 'study' },
  { name: 'Spring AI', icon: 'spring/spring-original', area: 'study' },
];

export const studying: L[] = [
  ['Desenvolvimento com IA', 'AI-assisted development'],
  ['Spec-Driven Development', 'Spec-Driven Development'],
  ['Orquestração de agentes', 'Agent orchestration'],
  ['Spring Boot com Spring AI', 'Spring Boot with Spring AI'],
  ['AWS, Docker e Kubernetes', 'AWS, Docker and Kubernetes'],
];

export const journey: { when: L; title: L; place: L; text: L }[] = [
  {
    when: ['Desde pequeno', 'Since childhood'], title: ['O começo', 'The start'], place: ['Em casa', 'At home'],
    text: ['Jogos, um computador sempre por perto e a curiosidade de resolver os problemas da casa.', 'Games, a computer always around and the curiosity to fix whatever broke at home.'],
  },
  {
    when: ['Ago 2024', 'Aug 2024'], title: ['Ciência da Computação', 'Computer Science'], place: ['UNIPÊ', 'UNIPÊ'],
    text: ['Bacharelado em João Pessoa, com conclusão prevista para julho de 2028.', 'Bachelor’s degree in João Pessoa, expected to finish in July 2028.'],
  },
  {
    when: ['Set – Dez 2025', 'Sep – Dec 2025'], title: ['Líder de back-end', 'Back-end lead'], place: ['Fábrica de Software · PMPB', 'Software Factory · PMPB'],
    text: ['Idealização, back-end em Django e apresentação do projeto aos líderes da polícia.', 'Concept, Django back-end and project presentation to police leadership.'],
  },
  {
    when: ['Nov 2025 – Dez 2026', 'Nov 2025 – Dec 2026'], title: ['Estágio em desenvolvimento', 'Software development intern'], place: ['Unimed João Pessoa', 'Unimed João Pessoa'],
    text: ['Sistemas internos críticos em Java e Spring Boot, com Oracle e PostgreSQL.', 'Business-critical internal systems in Java and Spring Boot, with Oracle and PostgreSQL.'],
  },
  {
    when: ['5 Jan 2027', 'Jan 5, 2027'], title: ['Desenvolvedor Júnior', 'Junior Developer'], place: ['Unimed João Pessoa · CLT', 'Unimed João Pessoa · Full-time'],
    text: ['A próxima órbita: efetivado no time.', 'The next orbit: joining the team full-time.'],
  },
];

export const certificates: L[] = [
  ['Spring Boot Expert · 58h', 'Spring Boot Expert · 58h'],
  ['Java Completo · Udemy · 77h', 'Complete Java · Udemy · 77h'],
  ['Capacitação em Dados · Minsait · 40h · 9,5/10', 'Data training · Minsait · 40h · 9.5/10'],
];
