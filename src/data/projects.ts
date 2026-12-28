export interface ProjectLink {
  label: string;
  type: 'code' | 'demo';
  url: string;
}

export interface Project {
  id: string;
  name: string;
  category: string;
  problem: string;
  solution: string;
  contribution: string;
  technologies: readonly string[];
  links: readonly ProjectLink[];
  featured: boolean;
}

// Selección editorial R1. Revisar contribuciones y permisos antes de publicar.
const selection = [
  {
    id: 'secretly',
    name: 'Secretly',
    category: 'Seguridad y privacidad',
    problem: 'Gestionar información sensible sin depender de almacenarla en texto plano en el servidor.',
    solution: 'Gestor de secretos diseñado para cifrar los datos en el navegador antes de enviarlos a una API.',
    contribution: 'Desarrollo de flujos de gestión de secretos en la interfaz y su ciclo de vida en la API.',
    technologies: ['Vue 3', 'FastAPI', 'PostgreSQL', 'Web Crypto API'],
    links: [
      { label: 'Frontend', type: 'code', url: 'https://github.com/jubalgo/secretly' },
      { label: 'API', type: 'code', url: 'https://github.com/jubalgo/secretly-api' },
    ],
    featured: true,
  },
  {
    id: 'skillmatch',
    name: 'SkillMatch Solidarity',
    category: 'Tecnología e impacto social',
    problem: 'Conectar a estudiantes con oportunidades para aplicar sus competencias digitales y a ONG con necesidades tecnológicas.',
    solution: 'Plataforma colaborativa que relaciona competencias con proyectos de voluntariado mediante una arquitectura por capas de dominio, aplicación e infraestructura.',
    contribution: 'Participación en el equipo de desarrollo: funcionalidades de administración y asignaciones en la API, y documentación de usuario.',
    technologies: ['React', 'Node.js', 'Express', 'PostgreSQL'],
    links: [
      { label: 'Frontend', type: 'code', url: 'https://github.com/jubalgo/skillmatch' },
      { label: 'API', type: 'code', url: 'https://github.com/jubalgo/skillmatch-api' },
    ],
    featured: true,
  },
] as const satisfies readonly Project[];

// Fallar durante el build si el catálogo contiene identificadores, contenido o enlaces inválidos.
export function validateProjects(projects: readonly Project[]): void {
  const ids = new Set<string>();
  for (const project of projects) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.id) || ids.has(project.id)) {
      throw new Error('Identificador de proyecto inválido o duplicado: ' + project.id);
    }
    ids.add(project.id);
    if (![project.name, project.category, project.problem, project.solution, project.contribution].every(value => value.trim()) ||
        !project.technologies.length || project.technologies.some(tech => !tech.trim())) {
      throw new Error('Ficha incompleta: ' + project.id);
    }
    const urls = new Set<string>();
    for (const link of project.links) {
      const url = new URL(link.url);
      if (!link.label.trim() || url.protocol !== 'https:' || url.username || url.password ||
          urls.has(url.href) || (link.type === 'code' && url.hostname !== 'github.com')) {
        throw new Error('Enlace inválido o duplicado: ' + project.id);
      }
      urls.add(url.href);
    }
  }
}

validateProjects(selection);
export const projects: readonly Project[] = selection;
export const featuredProjects = projects.filter(project => project.featured);
