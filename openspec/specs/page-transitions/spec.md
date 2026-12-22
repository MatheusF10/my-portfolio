# page-transitions Specification

## Purpose

Defines how the site loads and moves between views: the branded loading screen on the first visit, its hand-off into the first page, and the animation and feedback when the visitor navigates between pages.

## Requirements

### Requirement: Loading screen on first load
The system SHALL show a branded loading screen (the owner's initials and a progress indicator) from the first paint of a full page load, before any application script has run, in the visitor's resolved theme.

#### Scenario: First paint in dark theme
- **GIVEN** a visitor whose saved or system theme is dark
- **WHEN** they open any URL of the site
- **THEN** the first painted frame is the loading screen on the dark background, with no white flash and no "Loading…" text

#### Scenario: First paint in light theme
- **GIVEN** a visitor whose saved or system theme is light
- **WHEN** they open any URL of the site
- **THEN** the loading screen is painted on the light background

#### Scenario: No scrolling behind the screen
- **WHEN** the loading screen is up
- **THEN** the page cannot be scrolled and shows no scrollbar, until the screen starts leaving

### Requirement: Loading screen dismissal
The system SHALL keep the loading screen until the first page has rendered and the web fonts are loaded; on the home page also until the avatar still image is decoded. It SHALL stay at least 600 ms, and leave no later than 4 s after the page started loading even if a resource is still pending.

#### Scenario: Fast connection
- **WHEN** everything is ready 200 ms after navigation start
- **THEN** the loading screen starts leaving at about 600 ms, not before

#### Scenario: Slow resource
- **WHEN** the avatar still image has not decoded 4 s after navigation start
- **THEN** the loading screen leaves anyway and the page is usable

#### Scenario: Startup failure
- **WHEN** the application fails to render (route error, unknown URL, or a script that never runs)
- **THEN** the loading screen still leaves, revealing the error page, the not-found page, or whatever was rendered, within at most 8 s

### Requirement: Animated hand-off into the page
The loading screen SHALL leave with an animated exit (fading out with a slight scale and blur), and the page's entrance animations (hero text, avatar fly-in, navigation bar) SHALL start only when that exit starts, so the two crossfade.

#### Scenario: Home page entrance
- **WHEN** the loading screen starts leaving on the home page
- **THEN** the hero text staggers in and the avatar flies in from that moment, instead of having already played behind the loading screen

#### Scenario: Screen removed after exit
- **WHEN** the exit animation ends
- **THEN** the loading screen is removed and no longer intercepts pointer input or appears to assistive technology

### Requirement: Route change animation
On every navigation to another page, the system SHALL animate the new page in with a fade combined with a small upward lift and a blur that clears gradually (no snap into focus), the whole entrance lasting no more than 1 s. When it ends, the page keeps no filter or transform.

#### Scenario: Navigate from the navbar
- **WHEN** the visitor clicks "Projects" in the navigation bar
- **THEN** the projects page fades in with a small lift instead of appearing instantly

#### Scenario: Smooth focus
- **WHEN** the new page's blur clears
- **THEN** it eases out gradually over the end of the entrance rather than dropping to sharp in the first frames

### Requirement: Feedback while a page loads
When a navigation waits for page code to download, the system SHALL show a slim progress bar at the top of the viewport if the wait lasts longer than 150 ms, and SHALL NOT show placeholder text.

#### Scenario: Slow page chunk
- **WHEN** the visitor navigates to a page whose code takes 1 s to download
- **THEN** a thin gradient progress bar is shown at the top until the page renders

#### Scenario: Fast page chunk
- **WHEN** the page code arrives within 150 ms
- **THEN** no progress bar is shown

### Requirement: Prefetch after first load
After the loading screen has left, the system SHALL download the code of the other pages while the browser is idle, so later navigations normally do not wait.

#### Scenario: Navigation after idle
- **WHEN** the visitor has been on the home page for a few seconds and then opens the articles page
- **THEN** the page renders without waiting for its code to download

### Requirement: Reduced motion
When the visitor prefers reduced motion, the loading screen SHALL leave with a plain fade only, and the page entrance and route change animations SHALL NOT move, scale or blur content.

#### Scenario: Reduced motion first load
- **GIVEN** a visitor with `prefers-reduced-motion: reduce`
- **WHEN** the loading screen leaves
- **THEN** it only fades, and the page content appears in place without lifting or blurring
