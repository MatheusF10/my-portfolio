# Spec Delta

## Purpose

Gives the 3D avatar a calm resting face and a small set of expressions (smile, wink, blink) that react to the visitor, so it feels alive without being distracting.

## ADDED Requirements

### Requirement: Closed-mouth resting face
The avatar SHALL show a closed mouth (lips together in a soft smile, no teeth or mouth interior visible) whenever no smile expression is active.

#### Scenario: Idle visitor
- **WHEN** the 3D avatar is shown and no smile has been triggered
- **THEN** the mouth is closed and no teeth, tongue or mouth interior are visible

#### Scenario: Static image
- **WHEN** the static avatar image is shown
- **THEN** it depicts the closed-mouth resting face

### Requirement: Smile expression
The avatar SHALL be able to move smoothly from the resting face to an open smile and back, without any visible pop, gap or hole in the face at any point of the transition.

#### Scenario: Smile transition
- **WHEN** a smile is triggered
- **THEN** the mouth opens into the smile over a short ease (about 200–400 ms), holds, and closes back to the resting face

#### Scenario: Close-up during transition
- **WHEN** the face is viewed close up at any moment of the smile transition
- **THEN** the lips cover the edge of the mouth opening and no background shows through the face

### Requirement: Smile on interaction
The avatar SHALL smile when the visitor activates an interactive element of the page (a link or button, by pointer or keyboard).

#### Scenario: Click on a button
- **WHEN** the visitor clicks a link or button anywhere on the page while the avatar is visible
- **THEN** the avatar smiles

#### Scenario: Repeated clicks
- **WHEN** the visitor activates several elements in quick succession
- **THEN** the avatar keeps smiling until shortly after the last activation instead of restarting the smile each time

#### Scenario: Click on non-interactive content
- **WHEN** the visitor clicks plain text or empty space
- **THEN** the avatar does not smile because of that click

### Requirement: Wink expression
The avatar SHALL be able to wink: close one eye briefly while the other stays open.

#### Scenario: Wink
- **WHEN** a wink is triggered
- **THEN** exactly one eye closes and reopens within about half a second, while the other eye stays open

### Requirement: Spontaneous expressions
The avatar SHALL occasionally smile or wink on its own, at irregular intervals, never more often than once every few seconds.

#### Scenario: Visitor watching an idle avatar
- **WHEN** the avatar is visible and the visitor does nothing for 30 seconds
- **THEN** at least one spontaneous smile or wink has happened, and no two spontaneous expressions started less than 6 seconds apart

### Requirement: Natural blinking
The avatar SHALL blink with both eyes at irregular intervals of a few seconds, and SHALL NOT blink while winking.

#### Scenario: Blink rhythm
- **WHEN** the avatar is watched for 20 seconds
- **THEN** it blinks several times and the intervals between blinks are not all equal

### Requirement: Expressions only when animated
The avatar SHALL NOT play expressions when it is not animated (reduced motion, static fallback, or rendering paused because it is off-screen), and SHALL NOT queue them to replay later.

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion and clicks a button
- **THEN** the static avatar is shown and nothing changes on it

#### Scenario: Off-screen clicks
- **WHEN** the avatar is off-screen while the visitor clicks several buttons, and it then comes back into view
- **THEN** it does not play a burst of delayed smiles
