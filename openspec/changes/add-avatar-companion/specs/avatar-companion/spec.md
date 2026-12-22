# Spec Delta

## Purpose

Lets the avatar accompany the visitor through the home page: it docks beside each section and travels to the next one as the visitor moves through the page.

## ADDED Requirements

### Requirement: Single avatar on the home page
The home page SHALL show at most one avatar at a time.

#### Scenario: Scrolling between sections
- **WHEN** the visitor scrolls anywhere on the home page
- **THEN** there is never more than one avatar visible

### Requirement: Section anchors
The home page SHALL define one avatar anchor in each of the Hero, About, Projects, Skills, Learning and Contact sections. The Hero anchor keeps the avatar's current size and place; the other anchors sit beside the section heading at a smaller size.

#### Scenario: Anchor layout
- **WHEN** a section is displayed at desktop or mobile width
- **THEN** the docked avatar never covers the section's heading, text, cards or buttons

### Requirement: Heading makes room on arrival
A section heading SHALL stay aligned to the left with no room reserved while the avatar is elsewhere. When the avatar arrives, the heading SHALL slide aside in an animation to make room for it, and slide back when the avatar leaves, without changing the section's height. The centred Contact heading keeps a fixed spot above it instead.

#### Scenario: Avatar arrives at Skills
- **WHEN** the avatar travels to the Skills anchor
- **THEN** the Skills heading, until then aligned to the left, slides right while the avatar flies in, and the avatar lands in the room it opened

#### Scenario: Avatar leaves Skills
- **WHEN** the avatar travels from Skills to another section
- **THEN** the Skills heading slides back to the left and the content below it does not move up or down

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion
- **THEN** the heading makes room and gives it back without an animation

### Requirement: Docking at the current section
The avatar SHALL dock at the anchor of the section the visitor is currently reading, and SHALL scroll with the page while docked.

#### Scenario: Reading the Projects section
- **WHEN** the Projects section occupies most of the viewport
- **THEN** the avatar is docked at the Projects anchor and moves with the content when the visitor scrolls slightly

#### Scenario: Deep link
- **WHEN** the visitor opens the home page at `#contact`
- **THEN** the avatar is shown docked at the Contact anchor without first flying from the Hero

### Requirement: Travelling between anchors
When the current section changes, the avatar SHALL travel smoothly from its anchor to the new section's anchor, changing size on the way, in under about one second. A section SHALL only become current once the visitor has stopped scrolling in it for about 0.8 seconds, so headings are not pushed around while the visitor is scrolling past them.

#### Scenario: Scrolling from Hero to About
- **WHEN** the visitor scrolls down from the Hero until About is in the middle of the viewport and stops there
- **THEN** about 0.8 seconds later the avatar flies from the Hero anchor to the About anchor and shrinks to the About anchor's size

#### Scenario: Scrolling through a section without stopping
- **WHEN** the visitor scrolls through the Projects section without pausing
- **THEN** the avatar does not move to Projects and the Projects heading does not move

#### Scenario: Fast scrolling past several sections
- **WHEN** the visitor scrolls quickly from Hero to Contact
- **THEN** the avatar ends docked at the Contact anchor without stopping at the sections in between

#### Scenario: Navigation link
- **WHEN** the visitor uses a link that scrolls to a home-page section (for example `#about`)
- **THEN** the avatar travels to that section's anchor

### Requirement: Greeting on arrival
The avatar SHALL greet the visitor with a wink or a smile when it arrives at a new anchor, and SHALL look towards the visitor's pointer while docked.

#### Scenario: Arriving at Projects
- **WHEN** the avatar finishes travelling to the Projects anchor
- **THEN** it winks or smiles within about half a second of arriving

#### Scenario: Back and forth at a section boundary
- **WHEN** the visitor scrolls back and forth around the boundary of two sections several times within a few seconds
- **THEN** the avatar does not greet on every arrival

### Requirement: Reduced motion and static fallback
When the visitor prefers reduced motion, or the device gets the static avatar image, the avatar SHALL still appear at the current section's anchor but SHALL change anchor without a travelling animation.

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion and scrolls from Hero to Skills
- **THEN** the static avatar appears at the Skills anchor without flying there

### Requirement: Decorative and non-blocking
The avatar SHALL be hidden from assistive technology and SHALL NOT intercept pointer events on the content around or under it.

#### Scenario: Clicking under the avatar
- **WHEN** the avatar is travelling over a button and the visitor clicks that button
- **THEN** the button receives the click

### Requirement: Rendering only while visible
The 3D avatar SHALL stop rendering while it is outside the viewport, and SHALL keep the page's existing frame-rate guard so a slow device falls back to the static image.

#### Scenario: Avatar out of view
- **WHEN** the avatar's anchor is scrolled out of the viewport and the avatar is not travelling
- **THEN** no 3D frames are rendered until it is back in view
