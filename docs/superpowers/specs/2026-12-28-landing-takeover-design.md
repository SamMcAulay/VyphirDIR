# Landing takeover and Vyphir palette

Replaces the composition in `2026-09-07-landing-hub-design.md`. The fan of nav words stays; everything around it is new.

## Why

The owner loved the fan but found the rest of the landing page "very very boring", and wanted a page that fills the screen on desktop as well as on a phone. They picked this from a set of mock-ups, then asked for "more pinks and reds" using Vyphir's own colours, across the whole site.

## Landing page

- The nav word under the pointer or keyboard focus sets `data-scene` on `.hub`, and that scene fills the screen.
- **Home:** rows of the name sliding in opposite directions, the name large on top, background cycling pink, cherry, bubblegum. No splash art: the owner turned down every version of it.
- **Gallery, Commissions:** three slanted windows of random art and a card. The card's words come from the JSON data: names, open/closed, and each category's lowest price.
- **Socials:** the handle, repeated.
- Touch screens have no hover, so on wide layouts home, gallery and commissions take turns every 3.8 seconds.
- Upright screens get their own layout (picked by the owner from four pictures, 2026-12-29): a slanted strip of art for Gallery, one for Commissions, both always showing and tappable, and the socials below. No fan and no cards. It is chosen by aspect ratio, so sideways phones get the wide layout.
- Upright placement goes by the screen's width, never by height alone. Firefox on Android can report a page about 45% taller than the screen, which put five of the eight links out of reach.
- Reduced motion: nothing moves and scenes do not take turns.

## Palette

Sampled from the portrait. Tokens are named for the colour they hold.

| Page | Token | Was |
|---|---|---|
| Gallery, characters | cherry | teal |
| Commissions | pink | honey |
| Queue | coral | tabby |
| Terms, admin | rose | lavender |

Teal survives only for "commissions open" and "will draw". Both sit opposite a pink "no", so in red they would read as a no.

## Constraints

- No inline styles: the CSP drops them.
- Position with `transform` only. The page-fall clones do not read the separate `rotate` and `translate` properties.
- Images go through `responsiveImageProps`, and never include NSFW art.
