# Image sources

The redesign adds **no new photographs** and does not hotlink any image. Every photo on the site is a file that was already in this repository, served from the site itself.

## Status

| Files | Used for | Where they came from | Licence |
| --- | --- | --- | --- |
| `frontend/public/img/d*.jpg`, `p-*.webp`, `p-2.jpg`, `pp-*.jpg`, `pp-*.webp` | Wedding gown product photos, plus hero, collection and editorial sections | Already in the repository at its first commit (2025-12-21). No source is recorded. | **Not confirmed.** |
| `frontend/public/img/v*.jpg` | Veil product photos | Same as above | **Not confirmed.** |
| `frontend/public/img/a*.jpg`, `a4.webp` | Accessory product photos | Same as above | **Not confirmed.** |
| `frontend/public/img/r*.jpg`, `r7.webp` | Bridal robe product photos | Same as above | **Not confirmed.** |
| `frontend/public/img/w/*.webp` | Smaller copies of the photos above (480px and 960px wide), for faster loading | Generated from the originals by `frontend/scripts/optimize-images.php` | Same as the original each copy was made from |
| `frontend/public/favicon.svg` | Browser tab icon | Drawn for this redesign (a "P" monogram) | Original to this project |

**Before a public launch, the owner must confirm that Promise has the right to use each product photo**, for example because the atelier photographed the pieces, or the supplier or designer granted permission. Record the source and licence in this table. Replace any photo whose rights can't be confirmed.

The editorial sections (hero, collections, styles, the complete-look panel and *Bridal stories*) use the same product photos. Each picture shows a real product from the catalogue and is captioned with its name. No stock or AI-generated images are used.

## Images not used by the new site

These were in the previous version of the site. Their origin is unknown and they are not used, so they are not deployed:

- Moved to `frontend/design-archive/public-unused/` so Vite no longer copies them into the build: `Story.jpg`, `bbg.png`, `bg-2.png` to `bg-5.png`, `bg7.png`, `bg9.png`, `favicon.png`, `promise.png`, `vite.svg` (about 34 MB in total).
- Left in place but not imported anywhere, so they are not bundled: `frontend/src/assets/img/*` (`about-image.webp`, `bg8.png`, `bg9.svg`, `bg10.png`, `maps.png`, `our-process.jpg`, `size1.jpg`, `size2.jpg`, `tips.jpg`).
- Product photos that no catalogue entry refers to: `d10.jpg`, `d11.jpg`, `d13.jpg` to `d16.jpg`. Kept in case the atelier adds those gowns.

## Adding images later

- Use only photos the atelier owns or has written permission to use. Free photo sites may be used only under their licence terms; record the photographer, the page URL and the licence here.
- Never link to Pinterest or other sites' image URLs. Download the licensed file, add it to the repository or storage, and record it here.
- Product photos uploaded in the admin are stored on the `PRODUCT_IMAGE_DISK` disk; whoever uploads them is responsible for the rights.
- After adding photos to `frontend/public/img`, run `php frontend/scripts/optimize-images.php` (the PHP GD extension is required) to create the WebP copies.
