/** Contenido editorial aprobado en JW-12, E01 y E02 (18/12/2026). */
export const profile = {
  name: 'Junior Balcázar Gonzales',
  title: 'Desarrollo software con visión de negocio',
  introduction: 'Construyo aplicaciones y soluciones que conectan la ingeniería de software con problemas reales. Mi experiencia en datos, automatización y procesos de negocio forma parte de mi manera de entender el desarrollo de software.',
  biography: [
    'Mi trayectoria profesional no comenzó escribiendo código, sino analizando datos y entendiendo cómo funcionan los negocios. Durante años trabajé en reporting, automatización y mejora de procesos.',
    'Esa experiencia despertó mi interés por construir herramientas que resolvieran problemas reales. Con el tiempo, la programación dejó de ser únicamente una herramienta de trabajo y se convirtió en mi principal actividad profesional.',
    'Actualmente trabajo como desarrollador Full Stack, participando en la evolución de aplicaciones empresariales mientras continúo explorando nuevas tecnologías y formas de construir software. Me interesa especialmente la intersección entre ingeniería de software, automatización, inteligencia artificial y resolución de problemas de negocio.',
  ],
} as const;

export interface Milestone {
  period: string;
  title: string;
  organization: string;
  description: string;
}

export const experience: readonly Milestone[] = [
  {
    period: 'Septiembre 2026 – actualidad',
    title: 'Full Stack Software Developer',
    organization: 'Tigloo · Cliente: Tracasa',
    description: 'Evolución de aplicaciones empresariales, colaboración y desarrollo Full Stack.',
  },
  {
    period: 'Enero 2022 – septiembre 2026',
    title: 'Ingeniería de software y automatización',
    organization: 'SELK',
    description: 'Integraciones, herramientas de gestión y automatización de procesos, con experiencia transversal en marketing.',
  },
  {
    period: 'Julio 2013 – diciembre 2021',
    title: 'Reporting y mejora de procesos',
    organization: 'Konecta',
    description: 'Análisis de datos y automatización de procesos.',
  },
];

export const education: readonly Milestone[] = [
  {
    period: '2024 – 2026',
    title: 'Técnico Superior en Desarrollo de Aplicaciones Web',
    organization: 'Jobie',
    description: 'Título pendiente.',
  },
  {
    period: '2023 – 2024',
    title: 'Máster en Project Management',
    organization: 'Cerem',
    description: '',
  },
  {
    period: '2016 – 2020',
    title: 'Ingeniería de Sistemas Computacionales',
    organization: 'Universidad Privada del Norte (UPN)',
    description: 'Periodo de estudios universitarios.',
  },
];
