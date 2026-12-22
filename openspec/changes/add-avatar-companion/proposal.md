# Proposal

## Why

Today the avatar's mouth is always a wide open smile, it only blinks on a fixed 4 s beat, and it lives in the hero only: as soon as a visitor scrolls, the most personal element of the portfolio disappears. A calmer resting face that reacts to the visitor (a smile when they click, a wink now and then) and an avatar that travels with them through the page make the site feel like a guided, personal conversation rather than a static CV.

## What Changes

- The avatar's resting face has a **closed mouth** (a soft, closed-lip smile). The current open smile becomes an expression it moves into and out of smoothly.
- The avatar **smiles** when the visitor activates an interactive element (link, button), when it arrives at a new section, and occasionally on its own.
- The avatar **winks** (one eye) when it arrives at a new section and occasionally on its own; the regular two-eye blink becomes irregular instead of a fixed beat.
- The avatar is no longer confined to the hero. On the home page there is **one avatar** that **docks at an anchor in each section** (Hero, About, Projects, Skills, Learning, Contact) and **flies** to the next anchor as the visitor scrolls or navigates to a section, greeting them with a wink or smile on arrival.
- Visitors who prefer reduced motion, or whose device gets the static image, see the avatar at each anchor without the flight or expressions.
- `public/avatar.png` is re-captured with the closed-mouth resting face.

Out of scope: other routes (`/projects`, `/articles`, detail pages…) keep no avatar for now; speech bubbles or text from the avatar; head/body gestures beyond the existing idle motion.

## Capabilities

### New Capabilities
- `avatar-expressions`: the avatar's facial behaviour: closed-mouth resting face, smile and wink expressions, what triggers them and how often.
- `avatar-companion`: the avatar's presence across the home page: docking at a per-section anchor, travelling between anchors, greeting on arrival, and how this degrades (reduced motion, static fallback, off-screen).

### Modified Capabilities
<!-- None: `avatar-3d` (add-3d-avatar) has not been archived, so there is no main spec to modify yet. Its "Interactivity" (pointer follow), "Graceful fallback" and "Performance" requirements still hold and are refined, not replaced, by the two capabilities above. -->

## Impact

- `src/features/avatar/`: `mouth.ts` (animatable open/closed shape and skin cut), `Avatar.tsx` (expression driving, one-eye wink, irregular blink), new expression scheduler and a small event channel between the page and the canvas, `AvatarView.tsx` (resizable stage).
- New companion layer at the home-page level and an anchor component placed in `Hero.tsx`, `About.tsx`, `ProjectsSection.tsx`, `SkillsSection.tsx`, `LearningSection.tsx`, `ContactSection.tsx` (likely next to `SectionHeading`).
- `public/avatar.png` re-capture (closed mouth); possibly a smaller still for section anchors.
- No new dependencies. One WebGL canvas remains on the page.
