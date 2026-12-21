## ADDED Requirements

### Requirement: Navigation and routing
The system SHALL provide routes for home, projects, skills, courses, articles, their detail pages, and a not-found page.

#### Scenario: Unknown route
- **WHEN** a visitor opens an unknown URL
- **THEN** a not-found page with a link home is shown

### Requirement: Theme
The system SHALL support dark and light themes, default to the system preference, and remember the visitor's choice.

#### Scenario: Persisted choice
- **WHEN** a visitor toggles the theme and reloads
- **THEN** the chosen theme is applied without a flash of the other theme

### Requirement: Page metadata
The system SHALL set a document title and description per route.

#### Scenario: Detail page title
- **WHEN** a project page is opened
- **THEN** the document title includes the project title
