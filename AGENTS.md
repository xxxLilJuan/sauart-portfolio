# SauArt

For informal website requests, apply the following principles from pstack’s
[reframe](https://github.com/cursor/plugins/blob/c49a83a23da9d0c91acaa9be218beeee1708e908/pstack/skills/reframe/SKILL.md)
and [sharpen](https://github.com/cursor/plugins/blob/c49a83a23da9d0c91acaa9be218beeee1708e908/pstack/skills/sharpen/SKILL.md).

- Start with the user's own words, references, project files and current behavior.
  Translate the intended result into precise design, motion, audio or engineering
  terms. Resolve ambiguous wording from context when possible.
- Keep the requested scope and creative intent. Identify a practical way to
  verify the result. Compare prototypes when an experiment can settle a choice.
- For example, “the camera jumps while scrolling” could mean a discontinuity
  in scroll progress or dropped frames. Check both before changing the easing.
- For implementation requests, do the work and verify it. Keep explanations
  brief and in the user's language. Give a standalone prompt or glossary only
  when the user asks for one or explicitly invokes the corresponding skill.

## SauArt workflow

- Use the smallest relevant skill. For competing design ideas, use prototype
  for an isolated comparison. For motion timing use gstack-ui-motion. For
  elusive bugs use systematic-debugging. Use browser-verification for complex
  journeys. Direct fixes need no full review or prototype.
- Keep public copy in English and the name SauArt. Check current assets and
  data/projects.json before relying on older names or counts in CODEX-INSTRUKCIJA.md.
- Reuse a working preview or run `node preview.mjs 8142`. For visual changes,
  inspect desktop and mobile layouts for header overlap, clipping and legibility.
  For scroll scenes test fast scrolling, reversal, navigation links and reduced
  motion. Preserve interactive models, mesh views and audio controls.
- For performance work compare cold and repeat visits at the same viewport.
  Check transferred bytes, time until interaction and frame stalls as relevant.
  Report measured changes separately from estimates.
- Leave commits and pushes to the user unless explicitly requested.
