# Mobile UI Declutter Audit (390 px Width)

Measured on the rendered dismissal Result page (`/guide`) at 390 x 844 px viewport:

| Metric | Before Declutter | After Declutter |
| :--- | ---: | ---: |
| Distinct visible Result blocks above the fold (first 844 px screen) | 0* (wizard occupied first screen) | 3 (`status-banner`, `your-answer`, `consolidated-notice` + sticky action bar) |
| Total distinct visible blocks in Result view | 10 (9 in English; 10 in Amharic) | 4 (`status-banner`, `your-answer`, `consolidated-notice`, `accordions`) |
| Taps to reach top 3 next steps | Scroll past wizard + banner + badges | 0 (visible on first screen inside "Your answer") |
| Taps to reach full checklist | 0 (expanded far down the page) | 1 (tap "Full checklist" accordion) |
| Taps to reach evidence text | 1 (tap article chip) | 1 (tap "See the article" on status banner, or 2 via "Why" accordion) |
| Taps to reach official PDF highlight | 2 (tap article chip -> switch tab) | 2 (tap "See the article" -> "Show in the official PDF") |

\* Before declutter, the 5-step wizard remained expanded above the result on mobile, pushing the entire Result view below the fold.
