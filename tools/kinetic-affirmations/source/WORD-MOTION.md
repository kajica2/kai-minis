# Kinetic Affirmations • Word motion and vocabulary

## Try a one-minute comparison

1. Choose Customize, search for Music Practice and select it. Turn on Mix with current words and add Stage Presence. The central phrase stays in place.
2. Begin, then open Settings → Style. Compare Dissolve and Rise with the same hold and fade. To see all four effects in rotation, choose Mix. Lock the transition before trying Style Mutate. Mutation keeps hold and fade durations.
3. In Settings → Words choose My text. Use List to keep phrases together, or use Keywords for prose. Remove any unwanted suggestions, apply the selection and save the list if you want it available on this device.
4. For quieter motion, try Gentle Word Field. For a static composition choose Still field, set speed to zero or use the operating system's reduced motion setting.

## What changed

The old field reused a label at each position. A list could be much longer than the number of positions on a phone. Observation used eight fixed words. Storm continually created and removed individual animated elements. The new renderer uses a shuffled list and a staggered set of positions. Each position fades out, changes text while invisible and fades in. During normal continuous playback, the complete list cycles through without duplicate entries on screen. A short session can end before a long list finishes. A single entry stays visible. Minimal and zero density deliberately hide supporting words in the central-phrase layouts.

| Control or mode | Behavior |
| --- | --- |
| Dissolve, Rise, Bloom, Glide | Opacity alone, vertical motion, scale or side-to-side motion. Mix alternates these effects. |
| Default field | 1.5 seconds in, 5 seconds held, 1.5 seconds out, then a 0.2 second invisible interval per position. |
| Hold and Fade | 2–12 seconds held and 0.5–3 seconds for each fade. Hold applies to opacity. The underlying motion can continue. |
| Gentle Word Field | Twice the selected hold and 1.5 times each fade. |
| Mindful Observation and Word Storm | Separate rows pass in alternating directions. Observation uses 2.4 times the selected hold. |
| Thought Reframing | The initial thought gradually dims while alternative words circulate. |
| Text Focus | Lines lasting at least a second use short fades within the existing reading time. Pausing retains the remaining time. |

For GIF and video, Smooth loop keeps the central phrase in place and fades the surrounding words at both ends. Choose Use one word cycle to match the clip length to the selected mode’s fade and hold times. A cycle covers one change at each position. A long list may need many cycles.

These durations are adjustable starting points for testing comfort and legibility. No clinical effects or universal reading speeds are assumed.

## Word sources and privacy

The library contains 24 themed collections with 584 entries and 505 unique words or short phrases after normalization. The first ten retain their earlier indices. The additions include music practice, performance, nature, reflective prompts and two further Serbian collections. These are built into the app.

The user can paste text, choose a saved Text Focus reading, or open a UTF-8 TXT or TSV file up to 500 KB. No external vocabulary service is used. Lists accept at most 500 distinct entries of up to 500 characters each. Short phrases work best. Keyword analysis considers the first 50,000 characters and stops at 3,000 candidate types. It uses a short list of common English and Serbian words to filter candidates. Keyword ranking can lose meaning, especially negation. Review the results or use List for exact phrases.

Imported text is processed locally. A saved list, favorite or session profile can retain selected words in unencrypted browser storage. A session JSON download can include entered text. The app never pulls words from the journal.

## Research behind the choices

- [W3C guidance on pausing moving content](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) informed the pause controls for previews and playback. [MDN on reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) informed the static rendering path and the Text Focus fallback.
- [W3C easing functions](https://www.w3.org/TR/css-easing-1/) describes mapping progress to eased output. The renderer uses a smoothstep curve with flat endpoints for the fades. The exact curve and durations are design choices.
- [web.dev on animation performance](https://web.dev/articles/animations-guide) recommends avoiding repeated layout work. Word placement and text measurements are reused on a canvas. Animated frames use transforms and opacity. Canvas rendering still incurs drawing costs.
- [Unicode text segmentation](https://www.unicode.org/reports/tr29/) and [MDN on Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) informed word discovery and the Unicode-aware fallback. The fallback has limited accuracy in languages without spaces.
- [Mihalcea and Tarau, TextRank, 2004](https://aclanthology.org/W04-3252/) inspired the local ranking approach. Each candidate connects to the previous three eligible words. An undirected graph is scored for 15 iterations. This adaptation omits grammatical tagging and phrase merging. The user chooses which suggestions to keep.

## Verification

Run `npm run test:words` with Node 24. The tests exercise all list sizes from 1 to 500, opacity boundaries, seeded replay, static playback, Unicode input, limits and legacy profile defaults. The browser suite described in the [README](README.md) covers interaction, storage, responsive layouts and exports.
