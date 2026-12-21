## ADDED Requirements

### Requirement: Configurable appearance
The system SHALL render the avatar from traits (skin tone, hair style and colour, glasses, outfit colour) defined in the profile frontmatter.

#### Scenario: Trait change
- **WHEN** a trait value in the profile is changed
- **THEN** the avatar reflects it after rebuild or hot reload

### Requirement: Interactivity
The avatar SHALL idle-animate and turn its head toward the pointer.

#### Scenario: Pointer movement
- **WHEN** the pointer moves over the hero
- **THEN** the head orients smoothly toward it

### Requirement: Graceful fallback
The system SHALL show a static avatar image when WebGL is unavailable or reduced motion is preferred, and SHALL NOT block page content while the 3D code loads.

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion
- **THEN** no continuous animation runs and the static avatar is shown

### Requirement: Performance
The system SHALL stop rendering when the avatar is off-screen.

#### Scenario: Scrolled away
- **WHEN** the hero leaves the viewport
- **THEN** rendering pauses
