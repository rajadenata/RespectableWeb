# Respectable Generation

Website publik dan CMS multi-website Respectable Generation.

Dokumentasi: `docs/`. Implementasi dimulai dengan M0 — Fondasi dan Infrastruktur.

## Struktur

```text
respectable-generation/
├─ apps/
│  ├─ web/                       # Next.js: public site + CMS + BFF
│  └─ api/                       # Express REST API
├─ packages/
│  ├─ shared/                    # Zod, DTO, registry section, error code
│  ├─ ui/                        # Design system
│  └─ config/                    # tsconfig, eslint, prettier, tailwind
├─ infra/
│  ├─ docker/                    # Dockerfile web/api, compose lokal
│  ├─ nginx/                     # Konfigurasi reverse proxy
│  └─ scripts/                   # Backup, restore, cleanup, seed
├─ openapi/
│  └─ openapi.yaml               # Artefak generated
├─ docs/
│  ├─ PRD_Respectable_Generation_v2.md
│  ├─ IMPLEMENTATION_PLAN.md
│  ├─ DATABASE_DESIGN.md
│  ├─ API_DESIGN.md
│  ├─ PROJECT_STRUCTURE.md
│  └─ adr/                       # Architecture Decision Records
├─ .github/workflows/            # CI/CD
├─ package.json
├─ pnpm-workspace.yaml
├─ turbo.json
├─ .env.example
└─ README.md
```

See `PROJECT_STRUCTURE.md` for module boundaries, guardrails, and deployment topology.
