## ADDED Requirements

### Requirement: Home page
The system SHALL show the owner's headline, bio summary, avatar and featured projects.

#### Scenario: Featured projects
- **WHEN** projects are marked featured
- **THEN** they appear on the home page

### Requirement: Collection pages
The system SHALL provide list pages for projects, skills (grouped by category), courses and articles, and detail pages for projects and articles rendering the MDX body.

#### Scenario: Article detail
- **WHEN** a visitor opens an article
- **THEN** its title, date, tags and rendered body are shown

### Requirement: Tag filtering
The articles list SHALL be filterable by tag.

#### Scenario: Filter
- **WHEN** a tag is selected
- **THEN** only articles with that tag are listed
