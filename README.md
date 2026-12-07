# Graphic Designer Portfolio — MERN + full admin CMS

A multi-page portfolio for a graphic designer. **MongoDB · Express · React (Vite) · Node**, plain CSS (no Tailwind).
Everything you see on the public site is editable from the private admin address (see below).

## Quick start

Requirements: Node 18+ and MongoDB 4.2+ (local, or an Atlas connection string).

```bash
npm run install:all            # installs root, server and client
cp server/.env.example server/.env   # then edit MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
cp client/.env.example client/.env   # optional: choose your own private admin address
npm run dev                    # API on :5000, site on http://localhost:5173
```

* Public site: `http://localhost:5173`  ·  Admin: `http://localhost:5173/studio-dhruv-admin` (sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`; change it under *Account*).
* **Admin address:** set `VITE_ADMIN_PATH` in `client/.env` and rebuild. `/admin` is just a normal 404 page. A hidden address keeps bots and casual visitors out, but your password is the real lock, so keep it strong.
* **Upgrading an existing database:** on start, a one-time migration renames the sample designer to *Dhruv Indori*, switches a stored *system* theme to *light* and back-fills enquiry activity dates.
* On first start the server creates the admin and — if `SEED_SAMPLE=true` — sample pages, 8 generated-artwork projects and a portrait so nothing is empty. Set it to `false` for a blank site. `npm run seed:reset` rebuilds the sample content.

**Production:** `npm run build` then `npm start` — Express serves the built React app, the API and `/uploads` on one port. Keep `server/uploads/` and `server/backups/` on persistent storage.

## What's inside

| Public site | |
|---|---|
| **Hero — Glyph Wall** | Carved glyph wall. The name set in *Site & hero* is **spelled out by the wall's own glyphs**: as the cursor travels (touch: drag a finger; idle: it finishes itself), the glyphs inside each letter light up in the same style as the hover glow and stay lit until reload. No text is overlaid. |
| **Ring gallery** | The folio.mp4 idea: cards spiralling through a glowing vortex; scroll / drag / arrows / keyboard to travel, click for the case-study overlay (media, stats, rows, *Full case study*, optional link button, prev/next). |
| **Glitch Carousel** | Curled row of cards that resolve block by block; used in sections. |
| **Stacked Carousel** | 3D deck; used in sections and on every project page. Swipe/tap supported. |
| **Predictive Arc 4** | Footer background. |
| Other sections | Project grid (filters, masonry/list), media gallery, about, services, numbers, testimonials, marquee, text, CTA, contact form |
| **Navigation** | A floating *dock* at the bottom (morphs to a compact "current page" chip while scrolling down, expands on hover) plus a full-screen *index sheet*. Not a top bar. |
| **Footer** | Big CTA, explore / recent work / studio / social columns, legal links, rotating back-to-top. |
| **Messages (visitors)** | After sending the contact form, the enquiry is saved in the visitor's browser (an id plus a private key, with a cached copy of the thread). When you reply, they get a pop-up and a dot on the **Messages** button in the dock. *Later* hides the pop-up, and the conversation stays one tap away in the dock or menu. They can write back from the same panel. **It works like a live chat**: messages, “typing…” and “Seen” arrive instantly over a server-sent-events stream (with polling as a fallback), and nothing needs a reload. |
| Extras | **Light (white) by default**, dark and system themes from your palette, hand-drawn doodles (toggle), page-wipe transitions, reduced-motion support, `-webkit-tap-highlight-color: transparent`, every grid is `1fr 1fr` on phones. |

| Admin (`/admin`) | |
|---|---|
| **Folio projects** | Title, sub-title, description, year, category, tags, accent colour, stats, detail rows, media (drag to reorder, caption, choose cover), **link + custom button name** (button is hidden with no link, label defaults to "Visit"), visibility, duplicate, drag-reorder. |
| **Bulk upload** | Drop **files, a whole folder, or a .zip**. Each loose file → one project titled by its file name; each folder → one project (folder name) with all its images/videos. Edit titles afterwards. A "library only" switch skips project creation. |
| **Media library** | Upload, search, filter, rename, alt text, copy URL, multi-delete. |
| **Pages & sections** | Create pages (appear in the menu), reorder, hide. Per page: add / reorder / hide / duplicate sections; per section choose **what it shows** — all projects, hand-picked projects (ordered), a category, or hand-picked media — plus text, button, options, background, spacing, anchor. |
| **Site & hero** | Name written on the wall, hint text, hero buttons, glyph size/reach/trail, brand, **designer portrait (drag & drop / replace / remove)**, bio, contact details, **social links** (Instagram, Facebook, Pinterest, Behance, Dribbble, LinkedIn, X, YouTube, Vimeo, TikTok, Threads, GitHub, Medium, Telegram, WhatsApp, Flickr, email, website), extra nav links, dock button, footer text, legal links, SEO. |
| **Theme & fonts** | Default theme (system/dark/light), 10 ready **font pairings** (incl. handwritten/cursive + clean sans), per-role font (titles, sub-titles, description, buttons, menu) with weight, italic, case and letter-spacing, **upload your own font family** (.woff2/.woff/.ttf/.otf). |
| **Enquiries** | Conversation view (first message, visitor follow-ups, your replies), status (new/read/replied/archived), search, optional email copy of replies (set SMTP in `.env`), "open in mail app", CSV export. |
| **Notifications** | A bell in the admin top bar updates live (and polls as a fallback) for new enquiries and visitor follow-ups: badge, list, tab-title count, in-app toast and optional desktop alerts. |
| **Help callouts** | Every admin page opens with a short plain-language explanation; hide it and it collapses to a link. |
| **Admin look** | Its own neutral light/dark theme and system font, independent of the portfolio styling. |
| **Backups** | Snapshots of the whole folio (projects + the media records they use). Automatic after changes (last 30 kept), manual, download, restore, import. Also written to `server/backups/*.json` and mirrored to `server/backups/folio-latest.json`. |
| Drag & drop | Uploads everywhere (files / folders / zip), and drag-reorder on projects, media, sections, pages, socials, links, stats. Up/down arrows are provided for touch screens. |

## Notes

* **Fonts** load from Google Fonts at runtime, so they need an internet connection; uploaded fonts are self-hosted.
* **"Quercine" font:** I read this as expressive / cursive-style display fonts paired with a normal one. Pairings like *Marker + clean* and *Script + sans* do that; tell me if you meant something else.
* **Backups** cover your project data. Copy `server/uploads/` as well for a complete off-site backup of the images.
* Email is optional: without `SMTP_*` replies are saved in the admin and can be sent via your mail app.
* Server hardening included: helmet, rate-limited login and contact form, honeypot, sandboxed SVG uploads, JWT (7 days).

### Live chat notes
* Live updates use server-sent events on `/api/enquiries/stream` (visitors) and `/api/admin/enquiries/events` (admin). They work with plain Node. Behind nginx, keep `proxy_buffering off;` for `/api/` (the server also sends `X-Accel-Buffering: no`).
* The live channel lives in the server process. If you run more than one server instance, put Redis pub/sub behind `publish()` in `server/src/services/live.js`.
* Chat replies are not emailed by default. Tick “Also email a copy” in the admin for important ones (needs SMTP). The choice is remembered.


## Media shape, video, colours & footer (latest changes)

* **Orientation-aware project pages.** Each file's size is read on upload (images, MP4/MOV on the server; WebM and anything else is measured by the browser once and saved). Wide pictures get a full-width row, tall/square ones are paired side by side with equal heights, and a lone tall picture sits on its own stage with a blurred backdrop. Nothing is cropped and no row is taller than the browser window.
* **Choose the shape yourself.** *Shape of new uploads* (Auto-detect / Landscape / Portrait / Square) next to every upload box; per file in the project editor ("Shape on the site"); and in the Media library file details. Existing uploads get their size read automatically on the next server start.
* **Video.** Plays only while on screen, always muted for autoplay, tap to pause, sound button, a friendly message when a file can't be played. Re-encode phone videos as H.264 MP4 with `-movflags +faststart` for fastest start.
* **The deep stack** cards now keep each picture's real shape. The project grid has a new *auto* card shape (default).
* **Colour inputs** accept HEX (`#4c7272`, `#4c7`, `#4c727280`) or RGB/RGBA/HSL: project accent colour and the new *Theme & fonts → Theme colours* (light and dark separately).
* **Footer follows the theme** (Site & hero → Footer → *Footer colours* can force the old always-dark look).
