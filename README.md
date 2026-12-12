# ![Skinfolio · A League of Legends collection](assets/collection-header.svg)

Which skin would complete a champion's collection? Is anything on sale for my mains?
I built Skinfolio to answer those questions and keep track of individual color variants.

**[Explore the collection ↗](https://skinfolio.chanuar.com/)** · [Run it locally](#run-locally)

## From splash art to Rose Quartz

Search for `Hwei`, open **Winterblessed Hwei** and pick **Rose Quartz** from the nine
chromas beneath the painting. The card switches to the pink in-game model. Look at
the gold label to check whether I own that particular color.

<picture>
  <source media="(max-width: 600px)" srcset="assets/hwei-detail-stacked.webp">
  <img src="assets/hwei-detail.webp" alt="Two views of Winterblessed Hwei. The original shows the blue splash painting. Selecting the Rose Quartz swatch shows the pink character model and its owned status.">
</picture>

The interface is in Spanish. Use the arrow keys to browse skins and Escape to return to the collection.

## What should I look at next?

- **One skin to go** shows champions I collect with exactly one skin missing. Open a champion to see the gap.
- **New arrivals** shows up to eight of the most recently acquired skins I still own, with duplicates removed.
- **Offers for my mains** checks sales for unowned skins on my five highest-mastery champions with recorded mastery.

[See how the highlights are selected](src/products/skinfolio/model/collection.ts)

## Essence Emporium

The Emporium tab appears only while offers are active. It opens on owned skins
with no unlocked chromas, counting colors outside the sale when checking ownership.
Switch to all owned skins or browse the whole sale. Like the rest of the
collection, the tab excludes base skins.

The local collector (v0.4 or newer) updates the Emporium alongside ownership.
Apply its `supabase/migration-003.sql` once. The collector calls `sync_emporium`
to replace the current offers in one transaction. Each row in `emporium_chromas`
holds one chroma's ID, price and sale window. The collection reads the
`emporium_prices` view, which groups IDs by price and dates. Offers expire on
their own even if the client is offline. Skinfolio checks for new offers on
return to the page and every five minutes while visible. Future events need
only a normal sync.

## How a card gets its color

[CommunityDragon](https://www.communitydragon.org/) supplies the public artwork, rarity
and chroma IDs. Supabase supplies the IDs in my collection. When the two meet in the
browser, an owned skin appears in color and a missing skin carries a lock. A skin and
its chromas each have their own ID, which is why owning Hwei's original doesn't
automatically light up every swatch.

<p align="center">
  <img src="assets/card-data-flow.svg" alt="The public skin catalog flows from CommunityDragon through the edge worker to Skinfolio. Supabase sends owned skin and chroma IDs directly to Skinfolio.">
</p>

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
