# Responsiveness Audit Report

Project: portfolio-ishan-a446.vercel.app (Chandra Narayan Panda's portfolio)
Date: 12 December 2026
Status: changes are in the working tree. Nothing has been committed or deployed.

| Status | Meaning |
|---|---|
| PASS | Tested and verified |
| FIXED | Issue found and resolved |
| WARNING | Needs more checking |
| FAIL | Unresolved |
| NOT TESTED | No environment available |

## 1. Executive summary

The site already had a reasonable mobile layout, but the audit found several real faults. Some were invisible in a quick look: a direct link to `/#experience` did not work in every browser, and the page could go completely blank in browsers with limited speech support.

- All layout, navigation and accessibility faults found were fixed.
- The final automated run had **79 passed, 0 failed, 5 skipped** across Chromium, Firefox and WebKit.
- From 1280px to 1920px wide the desktop layout is unchanged: none of 124 measured headings, images, buttons and links moved by more than 2px.
- The first page load is 69% smaller (1,770 KB to 557 KB on mobile).
- **The Lighthouse performance targets (90 mobile, 95 desktop) were reached in some runs but not as a median.** The test laptop was too busy to give stable scores. See section 13.
- No physical phone, tablet or Mac was used. All device results are emulation.

## 2. Initial website audit

| Item | Finding |
|---|---|
| Stack | React 19, Vite 8, Tailwind CSS 4, Framer Motion 14, three.js (React Three Fiber) |
| Language | JavaScript. There is no TypeScript, so no type check applies |
| Pages | One page. Sections: Home, About, Services, Projects, Experience, Certificates, Contact |
| Vercel configuration | No `vercel.json`. Vercel's Vite defaults apply, and hash links need no rewrites |
| Existing tests | None |
| Baseline | A local build of the original code was byte-identical to the live JavaScript bundle, so "before" results describe the live site |
| Not present | Separate Education or Achievements sections, progress bars, dropdowns |

## 3. Original issues and root causes

| # | Issue | Where | Root cause | Status |
|---|---|---|---|---|
| 1 | Titles, badges and buttons overlapped the ticket stub | Certificates, 768px to about 1200px | The two-column ticket depended on window width, not the width of the ticket | FIXED |
| 2 | Opening `/#experience` stayed at the top (Chromium); reloading it did too (WebKit) | All sections | The browser looks for the section before React has drawn it | FIXED |
| 3 | Links landed 40px off in WebKit | Headings that slide in | WebKit's scroll anchoring treats the slide-in as a layout change | FIXED |
| 4 | Blank page | Browsers where `speechSynthesis` has no `addEventListener` | Unguarded call in the voice intro | FIXED |
| 5 | Page wider than the screen by 2 to 6px | Phones up to 480px | A hidden hover glow behind project cards. `overflow-x: hidden` on the body was masking it | FIXED, and the mask was removed |
| 6 | Tagline unreadable on top of the photo | Hero, about 500 to 767px | Photo sized from width only | FIXED |
| 7 | Tiny photo, large empty gap | Hero, upright tablets | Desktop sizing applied to a tall screen | FIXED |
| 8 | First menu item off screen and unreachable | Phones held sideways | Centred list in a container that could not scroll | FIXED |
| 9 | Page stuck, unable to scroll | Rotating or resizing to desktop with the menu open | The scroll lock was never released | FIXED |
| 10 | Close button partly off screen | Certificate viewer, landscape | Button placed above an image sized at 78% of the height | FIXED |
| 11 | Keyboard focus escaped the viewer and was lost on close | Certificate viewer | No focus handling | FIXED |
| 12 | "OPPORTUNITY?" cut off | Footer heading on phones | Font slightly too large for the line | FIXED |
| 13 | Skill names broken over two lines | Skills rows, all sizes | The moving row was allowed to shrink | FIXED |
| 14 | Skills partly hidden with reduced motion | Skills rows | Animation stopped but the row stayed cut off | FIXED |
| 15 | Low contrast labels (3.84 and 4.42, minimum 4.5) | 20 labels per page | 40% and 45% white text | FIXED, now 50% |
| 16 | Touch targets of 17 to 42px | Buttons, footer and email links | No minimum size on touch screens | FIXED |
| 17 | Service details hidden | Services on phones | Hidden below 768px | FIXED |
| 18 | Content stretched very wide, photo too small for the headline | Above 2560px | No upper limit | FIXED |
| 19 | Intro animation slower on slow devices | Preloader | Counted ticks instead of time | FIXED |

## 4. Browser compatibility issues

| Area | Change | Status |
|---|---|---|
| Speech events missing (some WebViews, older Safari) | Optional calls | FIXED, simulated in tests |
| Android voice codes (`en_IN`, not `en-IN`) | Both forms accepted | FIXED in code, NOT TESTED on Android |
| WebGL missing, or the 3D file fails to load | Error boundary, so only the decoration disappears | FIXED, simulated in tests |
| iPad Safari zooming into fields | Fields are at least 16px on touch screens | FIXED, size verified, zoom NOT TESTED |
| Notches and Dynamic Island | `viewport-fit=cover` with safe-area padding | FIXED in code, NOT TESTED on a device |
| Changing browser bars on phones | Hero is sized from its own height, not `vh` | FIXED in code, NOT TESTED on a device |
| Pinch zoom | Not disabled | PASS |

Tailwind CSS 4 itself needs Safari 16.4, Chrome 111 or Firefox 128 and later. Older browsers were already unsupported.

## 5. Section-by-section improvements

- **Header and menu:** clears notches; the menu scrolls and uses two columns in landscape; the page behind it cannot be scrolled or tabbed into; Esc returns focus to the button.
- **Hero:** the photo always stays below the tagline on phones; better proportions on upright tablets and very large screens. The robot image is now served in three sizes and loads after the intro.
- **About:** smaller image files for small screens; screen readers now get the introduction as one clean paragraph; the voice intro is safe in more browsers.
- **Skills:** names stay on one line; rows stay full on 4K screens; every skill is shown with reduced motion.
- **Services:** technology details now show on phones too.
- **Projects:** overflow removed at its source; responsive images.
- **Experience:** the timeline needed no layout change, and its content is untouched. Links to it now work in every engine tested.
- **Certificates:** each ticket chooses its layout from its own width.
- **Contact:** form logic is unchanged (it opens the visitor's email app). The 3D scene loads only when the visitor gets close and pauses when off screen.
- **Footer:** heading fits; larger touch targets; clears the home indicator.

Intentional visible changes: skills rows on one line, service details on phones, slightly brighter small labels, and the hero photo on tablets and on screens above 1920px. No wording, links or section order changed. A "Skip to content" link was added, which appears only for keyboard users.

## 6. Files modified

| File | Purpose |
|---|---|
| `index.html`, `src/index.css` | Viewport, fonts, shared sizing rules, safe areas |
| `src/App.jsx` | Hash links, reduced motion, skip link |
| `src/components/*.jsx` | Section fixes (all except the new file below) |
| `src/components/ErrorBoundary.jsx`, `src/useScrollLock.js` | New helpers |
| `src/assets/fonts/` | The same four font families, now served from this site instead of Google |
| `public/images/*-{480,768,800,1280,1920}.webp`, `public/certs/*-640.webp` | Smaller copies. All originals were kept |
| `tests/responsive.spec.js`, `playwright.config.js`, `package.json`, `package-lock.json`, `.gitignore` | Automated tests (development only, nothing added to the site) |

`public/images/robot-hero.webp` (964 KB) is no longer loaded by the page. It was kept as the master copy.

## 7. Before and after screenshots

Full pages at 320, 375, 390, 430, 768, 1024, 1366, 1920 and 2560px, plus hero views at 540, 820, 844 and 3440px:

- `docs/responsiveness/before/`
- `docs/responsiveness/after/`

Large images were scaled to 1400px wide to save space. In full-page captures the About paragraph looks dim because it lights up as the visitor scrolls.

| Width | Before | After |
|---|---|---|
| 768px, full page | ![before](docs/responsiveness/before/full-768x1024.webp) | ![after](docs/responsiveness/after/full-768x1024.webp) |
| 540px, hero | ![before](docs/responsiveness/before/hero-540x720.webp) | ![after](docs/responsiveness/after/hero-540x720.webp) |
| 820px, hero | ![before](docs/responsiveness/before/hero-820x1180.webp) | ![after](docs/responsiveness/after/hero-820x1180.webp) |

## 8. Device compatibility matrix

These are emulated screen sizes, not real devices.

| Device group | Emulated layout | Real device |
|---|---|---|
| iPhone SE, Mini, standard, Pro, Pro Max (320 to 430px) | PASS | NOT TESTED |
| Samsung, Pixel, OnePlus, Xiaomi, Realme, Oppo, Vivo (360 to 430px) | PASS | NOT TESTED |
| Phones in landscape (568 to 932px) | PASS | NOT TESTED |
| Foldables, open (about 600 to 820px) | PASS | NOT TESTED |
| iPad and Android tablets, both orientations | PASS | NOT TESTED |
| Windows laptop | PASS | WARNING: automated browsers on one Windows 11 PC only |
| MacBook, Chromebook, Linux | PASS | NOT TESTED |
| 2K, 4K and ultrawide monitors | PASS | NOT TESTED |

## 9. Browser compatibility matrix

| Browser | Result | Basis |
|---|---|---|
| Chromium engine | PASS | Full test suite |
| Firefox engine | PASS | Full test suite, except 3 tests that its automation cannot run |
| WebKit engine | PASS | Full test suite, except 2 tests that its automation cannot run. This is Playwright's WebKit on Windows, **not Safari** |
| Microsoft Edge 158 | PASS | Real browser; layout and console errors at 7 widths |
| Chrome, Brave, Opera, Samsung Internet | NOT TESTED | Same engine as Chromium, so a good result is likely |
| Safari on macOS; any browser on iOS | NOT TESTED | Same engine family as WebKit |
| In-app browsers (Instagram, LinkedIn and others) | NOT TESTED | Two common failures were simulated |

The five skipped tests: layout shift (Firefox, WebKit), the email hand-off (Firefox, WebKit) and touch emulation (Firefox).

## 10. Viewport testing results

| Check | Widths | Engines | Result |
|---|---|---|---|
| No horizontal overflow, no cut-off text | 34 widths from 320 to 3840px, including every requested width | 3 | PASS |
| Certificate text clear of the stub | 10 widths | 3 | PASS |
| Tagline clear of the photo | 5 sizes, including landscape | 3 | PASS |
| Desktop layout unchanged | 1280, 1366, 1440, 1920px | Chromium | PASS, 0 of 124 elements moved |

Original site for comparison: overflow at every tested width up to 480px, in all three engines.

Navigation, links and functions:

| Check | Result |
|---|---|
| Direct and reloaded `/#experience`, with and without reduced motion | FIXED |
| All menu links, active highlight, back and forward | PASS |
| Mobile menu open, close, Esc, rotate | FIXED |
| Resume file downloads and is a valid PDF | PASS |
| Contact form validation | PASS in 3 engines; the email hand-off PASS in Chromium |
| External links | PASS for 6 of 7. LinkedIn blocks automated checks, so WARNING: click it once by hand |
| Images load; no console errors or failed requests | PASS |

## 11. Accessibility testing results

| Check | Before | After |
|---|---|---|
| axe (WCAG 2.2 A and AA, best practice) | 20 contrast failures per page | 0 at 375, 768 and 1366px in 3 engines |
| Lighthouse accessibility | 97 | 100 |
| Touch targets of at least 44px high | Many below | PASS at phone and tablet sizes |
| Text enlarged to 200% | Overflowed | PASS |
| Keyboard use of menu and certificate viewer | Focus escaped | PASS |
| Screen reader (VoiceOver, TalkBack, NVDA) | | NOT TESTED |

Automated tools find only some accessibility problems. One known gap against WCAG 2.2.2: the moving skills rows have no pause button. They do stop when the visitor's device asks for reduced motion. WARNING.

## 12. Performance: what changed

| First load (mobile) | Before | After |
|---|---|---|
| Total download | 1,770 KB | 557 KB |
| Robot image | 964 KB | 81, 174 or 290 KB, depending on the screen |
| 3D code (242 KB compressed) | Always, at startup | Only near the Contact section |
| Fonts | Google stylesheet that delayed first paint | Own files, preloaded |

## 13. Performance testing results

These are laboratory measurements: Lighthouse 13.8, local production build with Brotli compression, 5 runs per version, alternating. They are not field data.

| Median (range) | Mobile before | Mobile after | Desktop before | Desktop after | Target |
|---|---|---|---|---|---|
| Performance | 55 (42 to 59) | **73 (61 to 96)** | 73 (62 to 81) | **69 (61 to 100)** | 90 / 95 |
| Largest Contentful Paint | 3.9 s | 2.3 s | 0.8 s | 0.5 s | 2.5 s |
| Total Blocking Time | 3,530 ms | 992 ms | 730 ms | 1,473 ms | |
| Cumulative Layout Shift | 0.007 | 0.003 | 0.019 | 0.005 | 0.1 |
| Accessibility | 97 | 100 | 97 | 100 | 95 |
| Best Practices | 100 | 100 | 100 | 100 | 95 |
| SEO | 100 | 100 | 100 | 100 | 95 |

**Read the performance scores with care.** The laptop was on low free memory with other programs running, and Lighthouse's own measure of CPU speed varied from 445 to 1,814 between runs. The desktop median looks worse after the changes because more of its runs fell in slow periods. In runs where the CPU benchmark was above 980:

| | Before | After |
|---|---|---|
| Desktop performance | 80 and 81 | 100 (one run) |
| Desktop Total Blocking Time | 415 and 433 ms | 24 ms |
| Mobile performance | 2 runs, both below 60 | 73, 84 and 96 |

| Target | Status |
|---|---|
| LCP, CLS, Accessibility, Best Practices, SEO (local) | PASS |
| Mobile 90+, Desktop 95+ | WARNING: reached in the best runs, not as a median |
| Interaction to Next Paint | NOT TESTED: needs real visitors |

After deploying, run PageSpeed Insights on the live address for a stable score. The largest remaining cost is drawing all sections at once during the intro. Splitting that work was tried, showed no gain, and was removed.

## 14. Production build results

| Check | Result |
|---|---|
| Development server | PASS |
| Lint | FIXED: 2 errors before, 0 now |
| TypeScript | Not applicable |
| Production build | PASS. One size warning remains for the 3D file, which now loads on demand |
| Production build served locally and tested | PASS: 79 passed, 0 failed, 5 skipped |

To repeat: `npm run build`, then `npm test`. On a new computer run `npx playwright install` first.

## 15. Remaining limitations

1. **WARNING: the live site tells search engines not to list it.** Its responses include `X-Robots-Tag: noindex`. This does not come from the code. Vercel normally adds it to addresses that are not the production domain, so check Project Settings, Domains. Until that changes, the site will not appear on Google, and a live SEO score will be lower than the local one.
2. Performance scores need confirming on the live site (section 13).
3. `npm audit` reports 4 issues (1 critical, 3 moderate) in `cross-spawn` and `minimatch`, pulled in by the lint tools. They are not part of the published site. `npm audit fix` offers an update, which was left out of this work.
4. The contact form needs an email app on the visitor's device. The email address is shown next to it as a fallback.
5. The skills rows have no pause button (section 11).

## 16. Recommended real-device testing

| Device | Check |
|---|---|
| iPhone with a notch or Dynamic Island, Safari | Both orientations; hero while the address bar hides; open a shared `/#experience` link; tap into the form |
| Android phone, Chrome and Samsung Internet | Menu, "Hear my intro", resume download |
| iPad, Safari | Portrait and landscape; rotate with the menu open |
| Instagram or LinkedIn app | Open the link from a message; scroll to the bottom; download the resume |
| Mac, Safari | Navigation links and the cursor effect on the photo |

## 17. Final production-readiness verdict

**Ready to deploy, with follow-up.** Every layout, navigation and accessibility fault found was fixed and verified in three browser engines, and the standard desktop design is unchanged. Before calling it finished: deploy to a Vercel preview, try it on one real iPhone and one real Android phone, run PageSpeed Insights, and resolve the `noindex` setting.
