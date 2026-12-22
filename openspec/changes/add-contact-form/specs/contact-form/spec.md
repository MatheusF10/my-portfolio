## ADDED Requirements

### Requirement: Contact form in the Contact section
The system SHALL present, in the home page Contact section, a form with a name, an email address and a message, plus a submit button, so visitors can write to the owner without the site exposing the owner's email address.

#### Scenario: Form is shown
- **WHEN** a visitor opens the home page and reaches the Contact section
- **THEN** they see the name, email and message fields and a submit button, together with the owner's social links

#### Scenario: Social links remain available
- **WHEN** the Contact section is shown
- **THEN** the owner's social links are still offered as an alternative to the form

### Requirement: Input validation
The system SHALL validate the form before sending: name required, email a well-formed address, message required with a minimum and a maximum length. Invalid fields SHALL show a message next to the field and nothing SHALL be sent.

#### Scenario: Empty submit
- **WHEN** a visitor submits the form with empty fields
- **THEN** each invalid field shows its error and no request is made

#### Scenario: Malformed email
- **WHEN** a visitor enters a value that is not an email address
- **THEN** the email field shows an error and no request is made

#### Scenario: Valid input
- **WHEN** all fields are valid and the visitor submits
- **THEN** the message is sent

### Requirement: Honeypot spam protection
The system SHALL include a field that is invisible to people and ignored by assistive technology and keyboard navigation. A submission in which this field is filled SHALL NOT be sent to the delivery service, and the visitor SHALL see the same success state as a real submission.

#### Scenario: Bot fills the hidden field
- **WHEN** the hidden field has a value at submit time
- **THEN** no request is made and the form shows the success state

#### Scenario: Person leaves the hidden field empty
- **WHEN** a visitor fills the form normally
- **THEN** the hidden field is empty and the message is sent

### Requirement: Submission states
The system SHALL show distinct sending, success and error states. While sending, the submit button SHALL be disabled to prevent duplicates. On success the fields SHALL be cleared and a confirmation shown. On failure the typed values SHALL be kept and an error SHALL be shown with the social links as an alternative.

#### Scenario: Sending
- **WHEN** a valid form is submitted and the request is pending
- **THEN** the button is disabled and indicates that it is sending

#### Scenario: Success
- **WHEN** the delivery service accepts the message
- **THEN** a confirmation is shown and the fields are cleared

#### Scenario: Failure
- **WHEN** the request fails or the delivery service rejects it
- **THEN** an error is shown, the typed values are kept, and the visitor can retry

### Requirement: Privacy notice
The system SHALL state next to the submit button that the data entered is sent to a third-party form service and used only to reply to the message.

#### Scenario: Notice visible
- **WHEN** the form is shown
- **THEN** the privacy notice is visible without any interaction

### Requirement: No email address published
The system SHALL NOT render the owner's email address, in any `mailto:` link or as text, nor include it in the built site files. The delivery service credential SHALL NOT be committed to the repository.

#### Scenario: Built site contains no address
- **WHEN** the site is built
- **THEN** neither the rendered pages nor the built files contain the owner's email address

#### Scenario: About details
- **WHEN** the About section is shown
- **THEN** its Details card lists no email row

#### Scenario: Delivery not configured
- **WHEN** the site is built without the delivery service credential
- **THEN** the Contact section shows the social links instead of the form, and no broken form is rendered
