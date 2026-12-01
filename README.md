# Product Portfolio Website

This repository powers my personal portfolio site showcasing my product work: case studies, experiments, and writing. The site highlights impact, process, and outcomes across projects, with a simple MDX-powered blog for longer-form content.

## What's inside

- **Product case studies**: High-signal write-ups of problems, approach, and measurable results
- **Project gallery**: Visual overview of shipped work, prototypes, and experiments
- **MDX blog**: Longer posts, notes, and learnings about product, design, and strategy
- **Responsive UI**: Fast, accessible, and works across devices

## Tech stack

- **Next.js 14** (App Router), **React**, **TypeScript**
- **Tailwind CSS** for styling
- **shadcn/ui** and **Magic UI** for components and motion
- **MDX** for blog content
- Optimized for **Vercel** deployment

## Content structure

- `src/data/resume.tsx`: Primary data source for experience, projects, and metadata
- `src/app/blog`: Blog index and post routing
- `content/*.mdx`: MDX posts (example: `content/hello-world.mdx`)
- `src/components/*`: UI components

## Local development

1. Install dependencies

   ```bash
   pnpm install
   ```

2. Run the dev server

   ```bash
   pnpm dev
### Environment variables

Copy `.env.example` to `.env.local` and fill in what you need. Each variable is
explained there. The site builds and runs with all of them empty.

Notes:
- The site chat runs on the Claude API and stays off unless `CHAT_ENABLED=true`. See `CHAT_WIDGET_README.md`.
- Never expose keys on the client; they are only read on the server.

### Security and secrets
- `.env.local` and other env files are gitignored (see `.gitignore`).
- Never commit real keys. If one leaks, revoke it with the provider and issue a new one.
- The chat API validates input and has rate and spend limits on the server.

   ```

3. Update portfolio content

   - Edit `src/data/resume.tsx` for profile, roles, skills, and projects
   - Add MDX blog posts under `content/`

## Tests

```bash
npm test
```

Playwright builds the site, starts it on port 3106 (override with `E2E_PORT`) and checks redirects, 404s, the sitemap and home page links over HTTP. No browser download is needed.

## Deployment

Deploy to Vercel from your repository. The default configuration works out of the box.

## License

Licensed under the MIT license. See `LICENSE` for details.
