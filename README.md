# Jubalgo — Portafolio profesional

Sitio personal de Junior Balcázar Gonzales. R1 es una evolución del sitio anterior, centrada en identidad profesional, trayectoria, proyectos seleccionados y contacto directo mediante LinkedIn. Astro estático, TypeScript y CSS nativo; sin backend, formulario, analítica ni PDF publicado en el artefacto R1.

**Estado:** candidato R1 en `r1/astro`. El sitio vigente continúa en GitHub Pages con el dominio `juniorbalcazarbc.com` hasta que el propietario autorice la publicación. No usar la raíz histórica como artefacto de R1.

## Desarrollo

Requiere Node 24 y npm 11 (ver `.nvmrc` y `package.json`).

```sh
git clone https://github.com/jubalgo/portafolio.git
cd portafolio
git switch r1/astro
npm ci
npm run dev
```

`npm run build` genera `dist/` noindex por defecto; `npm run preview` sirve el resultado local. No publicar previews: noindex no es control de acceso.

## Estructura

- `src/pages/`: rutas Inicio, Sobre mí, Proyectos y 404; robots y sitemap.
- `src/components/`, `src/layouts/`, `src/styles/`: interfaz, navegación y temas.
- `src/data/`: contenidos y enlaces profesionales (revisar antes de publicar).
- `src/assets/` y `public/`: recursos propios y públicos, CNAME y worker de transición.
- `scripts/`: validaciones SEO, navegador y ensayo de release.
- `docs/`: evidencias por incremento P05–P12.

Los archivos raíz de la versión anterior y su historial se conservan para trazabilidad y recuperación. No forman parte de `dist/` salvo recursos expresamente importados. El PDF histórico no se copia a la compilación R1; su existencia en Git o cachés previas es independiente.

## Validación

```sh
npm ci
npm run check
npm run build
node scripts/check-seo.mjs
R1_INDEXABLE=1 npm run build
node scripts/check-seo.mjs --release
npx playwright install --with-deps chromium
npm run test:browser
node scripts/check-release.mjs --candidate-only
```

El CI de validación no publica. Además ensaya el retorno a un checkout del commit histórico fijado. Véanse [P11](docs/P11.md) y [P12](docs/P12.md). No publicar el resultado indexable fuera del gate de release.

## Publicación y recuperación

GitHub Pages mediante workflow manual, condicionado a aprobación del propietario y a la configuración de Pages. Solo se carga `dist/`. Consultar [runbook P12](docs/P12.md); no ejecutar el workflow ni cambiar Settings/DNS hasta autorización explícita. La recuperación histórica volvería a exponer recursos retirados, incluido el CV: requiere decisión específica.

## Autor y licencias

Junior Balcázar Gonzales — [LinkedIn](https://www.linkedin.com/in/jbgonzales/). El README histórico citaba licencia MIT, pero no consta un archivo LICENSE en el árbol de referencia; no se introduce ni amplía una licencia por este cambio documental. Ver avisos de recursos y tipografías en `public/licenses/`; verificar derechos antes de reutilizar materiales.
