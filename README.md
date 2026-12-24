# Portfólio — Lucas Farias

Site pessoal em tema espacial: planeta 3D que dá para arrastar, objetos metálicos que reagem ao cursor,
uma lente que revela o que está escondido no espaço, português/inglês e rolagem animada.

## Stack

React 19, Vite 7, TypeScript, Three.js com React Three Fiber, GSAP (ScrollTrigger) e Lenis.
Sem banco de dados e sem back-end: é um site estático.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # checa os tipos e gera dist/
npm run preview   # serve o build
```

## Publicar na Vercel

Importe este repositório na Vercel. O preset **Vite** já é detectado (build `npm run build`, saída `dist`).

## Onde editar

- Textos, projetos, tecnologias e trajetória: `src/content.ts` (cada texto é `[português, inglês]`).
- Imagens: `public/projects` e `public/me`.
- Cores e materiais: variáveis no topo de `src/styles.css`.
- Cena 3D: `src/components/Scene.tsx`.
- Logo e ícones: `public/favicon.svg`, `public/logo-mark.svg` e os PNGs ao lado. O site também é instalável (PWA).

Logos das tecnologias: [Devicon](https://devicon.dev) (licença MIT em `public/icons`).
