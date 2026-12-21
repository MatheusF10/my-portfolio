## ADDED Requirements

### Requirement: Content authored as MDX files
The system SHALL load profile, skills, projects, courses and articles from MDX files in a `content/` folder.

#### Scenario: New file appears without code changes
- **WHEN** a valid MDX file is added to a collection folder
- **THEN** it appears in that collection's list and detail page

### Requirement: Frontmatter validation
The system SHALL validate each file's frontmatter against its collection schema and fail the build with the file path and field on error.

#### Scenario: Invalid frontmatter
- **WHEN** a required field is missing or has the wrong type
- **THEN** the build fails with a message naming the file and field

### Requirement: Drafts and ordering
The system SHALL exclude entries marked `draft: true` from production and order dated entries newest first.

#### Scenario: Draft hidden
- **WHEN** an article has `draft: true`
- **THEN** it is not listed or routable in a production build
