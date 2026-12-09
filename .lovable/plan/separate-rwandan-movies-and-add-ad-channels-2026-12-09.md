# Separate Rwandan movies and add ad channels

## What you will see

- A dedicated **Rwandan Movies** page and menu item, separate from translated/Agasobanuye and non-translated movies.
- A **movie section** choice in the admin upload form. Choosing Rwandan Movies requires a YouTube link, loads its details automatically, sets Rwanda/Kinyarwanda defaults, and plays on WatchBox7.
- Rwandan titles get their own home-page row and do not appear in the ordinary movie catalogue, trending row, or new-upload row.
- An **Ads & Offers** page with clickable sponsored cards. Each ad can have artwork, text, a destination link, and a channel/placement.
- Admin tools to create, activate/pause, and delete ads, with a click total for each ad. Ads open sponsor links in a new tab and are clearly labelled as advertising.

## Technical work

- Add an additive `is_rwandan` flag to movies and a database rule requiring a YouTube URL for Rwandan entries.
- Add public ad campaign and private click-event storage with admin-only management and click reporting; visitors can read active ads and record clicks only.
- Reuse the existing YouTube importer and player, movie-part grouping, and current visual style.
- Add focused tests for Rwandan filtering, YouTube-only validation helpers, and safe ad links; run existing tests and inspect the preview on desktop/mobile.
- Leave external ad-network integration until the advertising-service question is answered; the built-in sponsor ad channel works independently.
