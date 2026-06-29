# Job Hub

A free, local-first job aggregator that collects jobs from multiple ATS platforms, scores them against your resume, and displays them in one searchable dashboard.

**Not an auto-apply tool.** Apply manually on company sites.

## Features

- **Multi-ATS aggregation** — Greenhouse, Lever, Workday, Ashby, SmartRecruiters
- **Provider/plugin architecture** — add new ATS sources without touching the UI
- **Resume upload** — PDF parsing with local storage
- **ATS scoring** — keyword overlap (fast) or local embeddings via Transformers.js (semantic)
- **Search & filters** — title, company, remote, country, experience, ATS source
- **TanStack Table + React Query** — sortable job table with live refresh

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- TanStack Table & React Query
- Axios + Cheerio + Playwright (fetchers)
- Transformers.js (local embeddings, no API costs)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Upload your resume (PDF)
2. Click **Refresh Jobs**
3. Filter, search, and review ATS scores
4. Click **Apply** to open the company application page

## Adding Companies

Edit `src/config/companies.json`:

```json
{
  "company": "Stripe",
  "ats": "greenhouse",
  "board": "stripe"
}
```

Supported `ats` values: `greenhouse`, `lever`, `workday`, `ashby`, `smartrecruiters`.

## Project Structure

```
src/
├── app/              # Next.js pages & API routes
├── components/       # UI components
├── config/           # companies.json
├── fetchers/         # ATS-specific fetch logic
├── matcher/          # keyword & embedding scorers
├── parser/           # resume PDF parser
├── providers/        # plugin registry & providers
├── services/         # aggregator service
├── types/            # shared TypeScript types
└── utils/            # helpers
```

## Architecture

```
Provider Registry
    ├── GreenhouseProvider
    ├── LeverProvider
    ├── WorkdayProvider
    ├── AshbyProvider
    └── SmartRecruitersProvider
            │
            ▼
      Aggregator Service
            │
            ▼
       Normalized Job[]
            │
            ▼
      Resume Matcher → Sort by Score → UI
```

## License

MIT
