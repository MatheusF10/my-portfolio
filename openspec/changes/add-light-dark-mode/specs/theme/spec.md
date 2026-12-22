# Spec Delta

## Purpose

Lets visitors view the portfolio in a light or dark appearance, defaulting to their system preference and remembering an explicit choice.

## ADDED Requirements

### Requirement: Default follows system preference
The system SHALL use the visitor's `prefers-color-scheme` as the theme when no choice has been saved.

#### Scenario: System prefers light
- **GIVEN** no saved theme choice
- **WHEN** a visitor whose system prefers light opens the site
- **THEN** the light theme is shown

#### Scenario: System prefers dark
- **GIVEN** no saved theme choice
- **WHEN** a visitor whose system prefers dark opens the site
- **THEN** the dark theme is shown

### Requirement: Manual toggle
The system SHALL provide a control in the main navigation that switches between light and dark, and that exposes the current state to assistive technology.

#### Scenario: Switch theme
- **WHEN** a visitor activates the theme toggle
- **THEN** the whole page switches to the other theme immediately, without a reload

#### Scenario: Keyboard access
- **WHEN** a visitor focuses the toggle and presses Enter or Space
- **THEN** the theme switches and a visible focus indicator is shown on the toggle

### Requirement: Persisted choice
The system SHALL remember an explicit theme choice across visits and give it priority over the system preference.

#### Scenario: Reload keeps the choice
- **GIVEN** a visitor chose the light theme while their system prefers dark
- **WHEN** they reload or return later
- **THEN** the light theme is applied

#### Scenario: Storage unavailable
- **WHEN** persistent storage is blocked or throws
- **THEN** the site still renders, using the system preference, and the toggle still works for the current page

### Requirement: No flash on first paint
The system SHALL apply the resolved theme before the first paint of any page.

#### Scenario: Opposite of the default
- **GIVEN** a saved light choice on a system that prefers dark
- **WHEN** a page loads or is opened directly by URL
- **THEN** no frame is painted in the dark theme

### Requirement: System changes are followed until overridden
The system SHALL follow later changes of the system preference while no explicit choice is saved.

#### Scenario: OS switches while open
- **GIVEN** no saved theme choice
- **WHEN** the operating system changes between light and dark
- **THEN** the site updates to match without a reload

### Requirement: Readable in both themes
All text and interactive elements SHALL keep at least WCAG AA contrast (4.5:1 for body text) in both themes, including cards, badges, the navbar, code blocks and focus rings.

#### Scenario: Contrast check
- **WHEN** the foreground/background token pairs of each theme are measured
- **THEN** body and muted text meet 4.5:1 and borders/focus rings remain distinguishable

### Requirement: Avatar remains legible
The system SHALL display the 3D avatar and its still fallback legibly in both themes.

#### Scenario: Light theme hero
- **WHEN** the hero is shown in the light theme
- **THEN** the avatar has no dark halo or clipped edges against the page background, and the still and 3D renders match
