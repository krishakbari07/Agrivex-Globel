# Agrivex Global Impex — Agricultural Import & Export Website

Modern, static B2B international trade website for **Agrivex Global Impex** (Ahmedabad, Gujarat, India), built with **Astro**, **Tailwind CSS**, **GSAP + ScrollTrigger**, and **Lucide Astro**.

## Tech Stack

- **Framework:** Astro (Static Site Generation)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Animations:** GSAP + ScrollTrigger (with `prefers-reduced-motion` support)
- **Icons:** `@lucide/astro`
- **Data:** Centralized JSON data in `src/data/`
- **Deployment Target:** Vercel (Static Output)

## Project Structure

```text
agrivex-global-v2/
├── public/
│   ├── icons/               # Agrivex Global Impex leaf favicons & PWA/Apple touch icons
│   ├── images/              # Brand logo, world map SVG, agricultural footer SVG, flags & photography
│   ├── documents/           # Optional PDF brochure & certificate files
│   └── robots.txt
├── src/
│   ├── components/          # Reusable UI, navigation, forms, SEO, and map components
│   ├── data/                # Centralized JSON files (products, categories, markets, etc.)
│   ├── layouts/             # Base Layout with SEO, navigation, footer, WhatsApp, Quote modal
│   ├── pages/               # All static & dynamic Astro pages + sitemap.xml.ts
│   ├── scripts/             # Client-side navigation, GSAP animations, product filter, forms
│   └── styles/              # Global design tokens and Tailwind CSS config
├── astro.config.mjs
└── package.json
```

## Setup & Development

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start the development server:
   ```sh
   npm run dev
   ```
   (Per project rules, use `astro dev --background` when managing background dev servers.)
3. Build for production:
   ```sh
   npm run build
   ```
4. Preview the production build locally:
   ```sh
   npm run preview
   ```

## Content Management (Static JSON)

All website copy, commodities, categories, markets, and compliance records live in `src/data/`:

- **`src/data/products.json`**: Add, edit, or remove products. Rebuilding automatically regenerates `/products`, `/products/category/[slug]`, `/products/[slug]`, and `/sitemap.xml`.
- **`src/data/categories.json`**: Product category metadata and order.
- **`src/data/company.json`**: Headquarters, contact email, WhatsApp number, mission/vision/values, and statistics.
- **`src/data/markets.json`**: Verified export destinations and map coordinates.
- **`src/data/certifications.json`**: Pre-shipment inspection documents and accreditation verification records.
- **`src/data/gallery.json`**: Categorized gallery imagery with clear source labeling.
- **`src/data/languages.json` & `public/i18n/*.json`**: 20-language UI metadata and locally stored static translation packs (with automatic `dir="rtl"` for Arabic and Urdu, loaded on-demand with zero API keys or deprecated third-party widgets).

## Form Configuration (Contact & Request a Quote)

Because this is a static website with no backend server, forms submit to a configurable external endpoint (such as Formspree).

1. Create a form endpoint (e.g., on Formspree).
2. Set the environment variable before building or in Vercel Project Settings:
   ```env
   PUBLIC_FORM_ENDPOINT=https://formspree.io/f/your-form-id
   ```
3. Optional site URL override for canonical links and `sitemap.xml`:
   ```env
   SITE_URL=https://agrivexglobalimpex.com
   ```

If `PUBLIC_FORM_ENDPOINT` is not configured, the forms explicitly inform the user and direct them to email or WhatsApp instead of displaying a fake success message.

## Client Verification & Missing Assets Checklist

Items carried from the legacy site (`https://agrivex-globle-1.vercel.app/`) that should be confirmed with the client prior to final production launch:

1. **Office Landline Phone:** The legacy site listed `+91 (124) 456-7890` (Gurugram STD code / placeholder pattern) alongside WhatsApp `+91 91061 25051` while HQ is Ahmedabad, Gujarat. Confirm the official office phone number in `src/data/company.json`.
2. **Company Statistics & Country Count:** The legacy site showed `20+ Countries Exported To`, `70K+ Metric Tons Delivered`, and `7+ Years Trade Excellence` in its stats bar, while the map subtitle mentioned `45+ countries` and pinned `12` destinations. Verify exact audited metrics.
3. **Corporate Accreditations:** ISO 9001:2015, APEDA, FSSAI, and USDA/NPOP Organic were referenced on the legacy site, while the certificate cards with registration IDs were commented out. Upload verified PDF/image copies to `public/documents/` and update `src/data/certifications.json`.
4. **Corporate Brochure PDF:** The legacy site's brochure modal did not link to an actual PDF file. Place the verified PDF in `public/documents/` and update `company.json` (`brochure.available: true`, `brochure.pdfPath`).

## Deploying to Vercel (Client Review & Staging)

1. Push the repository to GitHub/GitLab/Bitbucket or run `vercel` CLI.
2. Vercel auto-detects Astro (`npm run build`, output directory `dist`).
3. Add environment variables in Vercel **Project Settings -> Environment Variables**:
   - `PUBLIC_FORM_ENDPOINT`: Your Formspree (or compatible static form endpoint) URL.
   - `SITE_URL`: Set to your Vercel preview URL or production domain.
   - `PUBLIC_PREVIEW_NOINDEX=true`: Add **only** for temporary client review deployments to prevent search engines from indexing staging URLs. Remove this variable before final production indexing.
4. Caching headers are preconfigured in `vercel.json` without introducing any Vercel-specific server runtime.

## Deploying to Hostinger (Final Production Static Hosting)

Because Astro generates a pure static site with zero Node.js runtime or database requirements, deploying to Hostinger shared/cloud hosting is straightforward:

1. Build the final production site locally with your production domain and form endpoint:
   ```sh
   SITE_URL=https://agrivexglobalimpex.com PUBLIC_FORM_ENDPOINT=https://formspree.io/f/your-form-id npm run build
   ```
   (Ensure `PUBLIC_PREVIEW_NOINDEX` is **not** set.)
2. Open Hostinger **hPanel -> File Manager -> `public_html`** (or connect via SFTP/FTP).
3. Upload the **entire contents** inside the `dist/` folder directly into `public_html/` (including hidden `.htaccess`).
4. Verify the included `public_html/.htaccess` handles:
   - Custom 404 page (`ErrorDocument 404 /404.html`)
   - Clean static directory URLs (`/about`, `/products`, `/products/onion`, etc.)
   - Gzip compression (`mod_deflate`) and browser caching (`mod_headers` / `mod_expires`)
   - **HTTPS Redirect**: Once Hostinger SSL is active on your domain, uncomment the `RewriteEngine On` HTTPS redirect block at the bottom of `.htaccess`.
5. Confirm `https://agrivexglobalimpex.com/sitemap.xml` and `https://agrivexglobalimpex.com/robots.txt` resolve with HTTP `200`.
