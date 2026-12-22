## ADDED Requirements

### Requirement: Experience collection
The system SHALL load professional experience from `content/experience/*.mdx`, validating each entry's frontmatter with a Zod schema with `company`, `role`, `start` (date), optional `end` (date), `summary`, `highlights` (list of strings), `stack` (list of strings), `confidential` (boolean, default false) and `draft` (boolean, default false). An invalid entry SHALL fail the build naming the file and field.

#### Scenario: Invalid entry
- **WHEN** an experience file lacks `company`
- **THEN** content validation fails naming the file and the field

#### Scenario: Open-ended role
- **WHEN** an entry has no `end`
- **THEN** it is shown as current ("Present")

### Requirement: Experience timeline
The home page SHALL show a timeline of visible experience entries, newest first, with company, role, period, summary and highlights. The section SHALL NOT render when there are no visible entries. Draft entries SHALL be hidden in production.

#### Scenario: Order
- **WHEN** several entries are visible
- **THEN** the one with the latest `start` appears first

#### Scenario: Only drafts
- **WHEN** every entry is a draft in a production build
- **THEN** the Experience section is not rendered

### Requirement: Confidential engagements
Entries marked `confidential` SHALL be written generically, without naming the end client, and SHALL describe the owner's own contribution rather than the whole project.

#### Scenario: Confidential entry
- **WHEN** an entry is `confidential: true`
- **THEN** the rendered entry shows a "Client details withheld" marker and contains no client name
