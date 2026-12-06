# ![Skinfolio — A League of Legends collection](assets/skinfolio.svg)

Find the one skin missing from a favorite champion, see which chromas you own,
or open the artwork for a closer look. Skinfolio groups my League of Legends
collection by champion. The interface is in Spanish.

**[Explore the collection](https://skinfolio.chanuar.com/)**

## Inside the collection

- **Owned or missing?** Colored cards mark owned skins. A dimmed card with a lock
  marks a missing skin. Filter by ownership or rarity, or jump straight to
  champions one skin away from completion.
- **Skins and chromas.** Open a card to inspect its artwork and chromas. Use the
  arrow keys to move through the selection.
- **What's changed?** Check recent acquisitions and offers for the champions
  with the highest mastery. Other cosmetics and match history appear when
  their data is available.

## Where the data comes from

| Source                                              | What it provides                                               |
| --------------------------------------------------- | -------------------------------------------------------------- |
| [CommunityDragon](https://www.communitydragon.org/) | The public League cosmetic catalog and artwork.                |
| Supabase                                            | Personal collection data, including skin and chroma ownership. |

In production, `/api/skins` serves a validated public catalog, cached at the
edge and in the browser for one hour. If the endpoint fails, the app requests
the catalog directly from CommunityDragon. Local development uses CommunityDragon
directly. The personal collection is read separately through the Supabase REST API.

## Run locally

Use Node.js 22 (the repository default) and npm. The minimum supported Node
version is 20.19.

```bash
git clone https://github.com/chanuar/skinfolio.git
cd skinfolio
npm ci
npm run dev
```

You can browse the public catalog immediately. To load personal collection
data, copy `.env.example` to `.env`, set the two values below, then restart Vite.

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Use a browser-safe publishable key and protect the exposed tables with Row
Level Security. Keep service-role keys out of the frontend.

## Development

Built with React 19, React Router 7, TypeScript and Vite. Vitest and Testing
Library cover the application. ESLint and Prettier check code style.

| Path                      | Contents                                                      |
| ------------------------- | ------------------------------------------------------------- |
| `src/products/skinfolio/` | Collection routes, components, models, API clients and styles |
| `src/app/`                | Startup, routing, metadata and the 404 page                   |
| `src/worker.ts`           | Production endpoint for the public catalog                    |
| `src/shared/config/`      | Browser-safe Supabase configuration                           |
| `src/test/`               | Shared test setup                                             |

Before opening a pull request, run:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Use `npm run test:watch` while developing, `npm run format` to apply formatting,
and `npm run preview` to serve the production build locally. Husky runs
lint-staged before commits and type checks and tests before pushes.

Skinfolio is a personal, unofficial project and is not affiliated with Riot Games.
