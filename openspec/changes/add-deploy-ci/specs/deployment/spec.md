## ADDED Requirements

### Requirement: Quality gate
Every pull request SHALL run typecheck, lint, tests and build, and merging SHALL require them to pass.

#### Scenario: Invalid content
- **WHEN** a pull request contains invalid frontmatter
- **THEN** CI fails

### Requirement: Automatic publish
Merging to the main branch SHALL publish the static site.

#### Scenario: Deep link
- **WHEN** a visitor opens a deep link directly
- **THEN** the site loads the correct page
