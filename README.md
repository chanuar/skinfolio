# ![Skinfolio — A League of Legends collection](assets/collection-header.svg)

Which skin would finish a champion's collection? Is anything on sale for my mains?
Skinfolio lets me browse my League of Legends collection with those questions in mind,
right down to the color of Hwei's paintbrush.

**[Explore the collection ↗](https://skinfolio.chanuar.com/)** · [Run it locally](#run-locally)

## From splash art to Rose Quartz

Open **Winterblessed Hwei** and the splash painting fills the card. Beneath it are nine
chromas, each a different color variant of the same skin. Pick **Rose Quartz** and the
painting gives way to the pink in-game model. The gold ownership label follows the
selection, so you can check the skin and each chroma separately.

<picture>
  <source media="(max-width: 600px)" srcset="assets/hwei-detail-stacked.webp">
  <img src="assets/hwei-detail.webp" alt="Two views of Winterblessed Hwei. The original shows the blue splash painting. Selecting the Rose Quartz swatch shows the pink character model and its owned status.">
</picture>

Try it in the Spanish interface: search for `Hwei`, open `Winterblessed Hwei`, then
select `Rose Quartz`. The arrow keys move between skins; Escape returns to the card.

## What should I look at next?

| In the collection       | What earns a place there                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **One skin to go**      | A champion I already own skins for and whose set is missing exactly one. Open the selection to see the gaps.     |
| **New arrivals**        | The eight most recent distinct skin acquisitions that are still in the collection, when that many are available. |
| **Offers for my mains** | Current offers on skins I still need for my five highest-mastery champions with recorded mastery.                |

These selections come from the same collection you browse. The [selection rules](src/products/skinfolio/model/collection.ts) show how acquisition dates, mastery and ownership decide what appears.

## How a card gets its color

[CommunityDragon](https://www.communitydragon.org/) supplies the public artwork, rarity
and chroma IDs. Supabase supplies the IDs in my collection. When the two meet in the
browser, an owned skin appears in color and a missing skin carries a lock. A skin and
its chromas each have their own ID, which is why owning Hwei's original doesn't
automatically light up every swatch.

```mermaid
flowchart LR
    catalog["CommunityDragon"] -->|Public skin catalog| worker["Edge worker"]
    worker -->|GET /api/skins| collection["Skinfolio"]
    ownership["Supabase"] -->|Owned skin and chroma IDs| collection
```

The [worker](src/worker.ts) validates and compacts the public skin catalog and caches it
for one hour at the edge and in the browser. Ownership travels separately through the
Supabase REST API. During local development, or if the production endpoint fails, the
[catalog client](src/products/skinfolio/api/catalog.ts) reads from CommunityDragon directly.

## Run locally

Use Node.js 22 (the repository default) and npm. The minimum supported Node version is 20.19.

```bash
git clone https://github.com/chanuar/skinfolio.git
cd skinfolio
npm ci
npm run dev
```

That is enough to browse the public catalog. To display your own collection, connect
a Supabase project populated with the collection data Skinfolio expects.

<details>
<summary>Configure personal collection data</summary>

Copy `.env.example` to `.env`, set the following values and restart Vite.

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Use a browser-safe publishable key, protect exposed tables with Row Level Security,
and keep service-role keys out of the frontend.

</details>

<details>
<summary>Development and checks</summary>

Skinfolio uses React 19, React Router 7, TypeScript and Vite. Start in
[`src/products/skinfolio/`](src/products/skinfolio/) for collection components,
models and API clients. [`src/app/`](src/app/) handles startup, routing, metadata
and the 404 page. Browser-safe configuration lives in [`src/shared/config/`](src/shared/config/)
and shared test setup in [`src/test/`](src/test/).

Before opening a pull request, run:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

`npm run test:watch` runs Vitest while you work. `npm run format` applies
Prettier, and `npm run preview` serves the production build locally. Husky runs
lint-staged before commits and type checks and tests before pushes.

</details>

Skinfolio is a personal, unofficial project and is not affiliated with Riot Games.
