# GUESS & BET ONLINE
## Multiplayer Numeric Guessing & Betting Party Game

Version 1.0

---

# 1. Project Overview

Create an original online multiplayer party game inspired by the general concept of estimating numerical answers and betting virtual points on the most likely winning guess.

The game is designed for friends to play together in private online rooms.

Players take turns acting as the Question Setter. During each setter's round, the other players submit numerical estimates and place betting markers on the available estimates.

The game must support two question modes:

1. AI Question Mode.
2. Custom Question Mode.

The application must be fully playable online, with synchronized game phases, server-authoritative game logic, scoring, betting, and results.

Do not reproduce the original branding, artwork, logos, proprietary visual design, or exact presentation of existing board games.

Create an original brand and game identity.

---

# 2. Product Goals

- Play with friends online.
- Create private rooms.
- Join through room codes or invitation links.
- Support multiple players.
- Support configurable rounds.
- Rotate the question-setter fairly.
- Support AI-generated questions.
- Support custom questions.
- Keep guesses private until the reveal.
- Allow players to bet virtual markers.
- Automatically calculate winning slots and scores.
- Provide a leaderboard.
- Support rematches.
- Support reconnecting players.
- Support Thai and English.
- Work on desktop, tablet, and mobile browsers.
- Prefer free-tier services.

Public matchmaking is not required for MVP.

---

# 3. Original Branding

Create a unique game name and branding.

The previous working title is "Guess & Bet Online" but this is not necessarily the final public name.

Requirements:

- Original name.
- Original logo.
- Original typography.
- Original color palette.
- Original UI design.
- Friendly party-game atmosphere.
- Easy to understand.
- Suitable for Thai and English players.
- Avoid copying the visual identity of existing board games.

---

# 4. Players and Rooms

## 4.1 Room Creation

A player can:

- Create a room.
- Set a display name.
- Select the number of rounds.
- Choose question mode.
- Configure gameplay settings.
- Share a room code.
- Share an invitation link.
- Start the game when players are ready.

## 4.2 Joining

Players can join using:

- Room code.
- Invitation link.

Players must choose a display name.

Prevent duplicate or conflicting player identities within the same room where practical.

## 4.3 Room Lobby

Display:

- Room code.
- Invitation link.
- Player roster.
- Player status.
- Host indicator.
- Ready indicator.
- Number of rounds.
- Question mode.
- Game settings.
- Setter rotation preview.
- Start button for host.

The host should be able to start the game when the minimum player requirement is met.

Suggested minimum: 3 players.

Suggested maximum: 10 players, configurable if practical.

## 4.4 Host

The host is responsible for:

- Creating the room.
- Configuring settings.
- Starting the game.
- Managing the lobby.
- Initiating a rematch.

The host is not automatically the Question Setter.

The host must participate in the game normally unless their turn is assigned as setter.

If the host disconnects, support host transfer to another active player.

---

# 5. Game Configuration

Allow the host to choose the number of rounds before starting.

Suggested options:

- 4 rounds.
- 6 rounds.
- 8 rounds.
- 10 rounds.
- 12 rounds.
- 15 rounds.
- 20 rounds.
- Custom rounds.

The game should preview the setter rotation before the game starts.

---

# 6. Question Setter Rotation

Players take turns being the Question Setter.

Each round is one player's question round.

Example:

Players: A, B, C, D

Rounds: 8

Rotation:

Round 1: A

Round 2: B

Round 3: C

Round 4: D

Round 5: A

Round 6: B

Round 7: C

Round 8: D

If the number of rounds is not divisible by the number of players, distribute the extra setter turns as fairly as possible.

The rotation must be determined before the game starts.

The setter must not:

- Submit a guess for their own question.
- Bet on their own question.
- Receive a setter-specific scoring bonus.
- Receive penalties for hosting a round.

The setter's role is to provide and manage the question for that round.

---

# 7. Game Modes

## 7.1 AI Question Mode

The AI generates a question with a numerical answer.

The AI question package must include:

- Question.
- Correct numerical answer.
- Unit.
- Optional explanation.
- Optional source.
- Optional category.
- Difficulty.
- Validation metadata where appropriate.

The setter privately sees the generated question and answer.

The setter must be able to:

- Approve the question.
- Regenerate the question.
- Change category.
- Change difficulty.
- Preview the question.
- Preview the answer.
- Start the round after approval.

The setter must approve the question before it is visible to other players.

The setter is not allowed to expose the correct answer before the reveal phase.

## 7.2 AI Categories

Support:

- General Knowledge.
- History.
- Geography.
- Science.
- Technology.
- Sports.
- Entertainment.
- Food.
- Lifestyle.
- Business.
- Art and Culture.
- Random / Mixed.

## 7.3 Difficulty

Support:

- Easy.
- Normal.
- Hard.
- Expert.
- Mixed.

The AI should generate questions suitable for party-game play.

Questions should be:

- Clear.
- Answerable with a numerical value.
- Interesting.
- Not overly obscure unless Expert is selected.
- Suitable for a group of friends.
- Unambiguous.
- Non-controversial by default.

Avoid questions that have multiple plausible answers without a defined reference.

For questions that can change over time, the answer should specify an appropriate date or reference point.

For questions involving measurements, currencies, counts, percentages, distances, ages, populations, or statistics, specify the correct unit.

## 7.4 AI Fallback

If the AI provider is unavailable:

- Do not block the entire game.
- Use an internal fallback question bank where possible.
- Clearly indicate that the question came from the fallback bank.
- Allow the setter to regenerate or select another question.
- Avoid presenting a fallback question as freshly generated by AI.

## 7.5 Custom Question Mode

The setter manually creates the question.

Fields:

- Question text.
- Correct numerical answer.
- Unit.
- Category, optional.
- Explanation, optional.
- Source, optional.
- Difficulty, optional.

The setter can preview the question before starting the round.

Validate the correct answer.

Support reasonable decimal values.

Do not force integer-only answers unless the question explicitly requires integers.

---

# 8. Question Library

Support a reusable question library.

Features:

- Create question.
- Edit question.
- Delete question.
- Duplicate question.
- Save question.
- Preview question.
- Import questions.
- Export questions.
- CSV support.
- JSON support.

Question library records should contain:

- Question.
- Answer.
- Unit.
- Category.
- Difficulty.
- Explanation.
- Source.
- Creation date.
- Optional tags.

Questions stored in the library must not automatically expose answers to guessing players during a game.

---

# 9. Round Structure

Each round follows this sequence:

1. Select the assigned Question Setter.
2. Prepare the question.
3. Setter approves the question.
4. Question is shown to guessing players.
5. Players submit guesses.
6. Players lock guesses.
7. Guesses are revealed simultaneously.
8. Guesses are sorted.
9. Betting phase begins.
10. Players place betting markers.
11. Bets are locked.
12. Correct answer is revealed.
13. Winning slot is determined.
14. Scores are calculated.
15. Round results are displayed.
16. Continue to the next round.

The setter cannot guess or bet in their own round.

---

# 10. Guessing Phase

All eligible players except the setter submit a numerical estimate.

Requirements:

- Guesses must remain private before the reveal.
- Players can edit their guesses before locking.
- Players must lock their guesses.
- Once locked, a guess cannot be changed unless the host resets the phase under a valid recovery scenario.
- The server validates the guess.
- The server stores the authoritative guess.

Allow numerical values, including decimals where appropriate.

Display a clear locking status.

The guessing phase ends when all eligible players have locked their guesses or when a host-controlled phase timeout is reached, if timeouts are enabled.

Do not automatically reveal incomplete guesses without clearly indicating the status.

---

# 11. Guess Reveal

After the guessing phase:

- Reveal all guesses simultaneously.
- Sort estimates from lowest to highest.
- Display player names associated with each estimate.
- Merge identical numerical estimates into one slot.
- Display duplicate guesses as a shared slot.

Example:

10 — Player A

25 — Player B, Player C

40 — Player D

75 — Player E

100 — Player F

Players sharing the same estimate must be displayed together.

Duplicate guesses must not create duplicate betting slots.

---

# 12. ALL TOO HIGH Slot

Add a special betting slot:

ALL TOO HIGH

This slot represents the possibility that all submitted estimates are higher than the correct answer.

The slot must always be available during the betting phase.

It is not an actual numerical estimate.

It must be treated as a separate betting slot.

If all player estimates are greater than the correct answer, ALL TOO HIGH is the winning slot.

---

# 13. Betting Rules

## 13.1 Betting Markers

Each eligible player receives exactly two virtual betting markers per round.

The Question Setter receives no betting markers for their own round.

Markers are virtual points used for gameplay.

They are not real money.

They do not represent monetary value.

There is no virtual balance management.

There is no bankruptcy system.

There is no real-money gambling.

## 13.2 Marker Placement

Each eligible player may place:

- Both markers on the same slot.
- One marker on one slot and the other marker on a different slot.
- One marker only.
- Zero markers.

Betting is not compulsory.

Markers can be placed on:

- Any numerical estimate slot.
- ALL TOO HIGH.

Default rule: Players may bet on their own estimate slot.

Provide an optional setting to disable betting on one's own estimate.

## 13.3 Betting UI

Provide a clear betting interface.

Each slot must show:

- Numerical estimate.
- Player names associated with the estimate.
- Number of markers currently placed by the player.
- Total markers placed by all players, if public visibility is configured.
- Slot selection interaction.

ALL TOO HIGH must have its own distinct visual treatment.

Players must be able to move markers before betting is locked.

After locking, bets cannot be changed.

Do not reveal other players' marker placements before betting is locked unless the host explicitly enables a public betting mode.

Default betting visibility: Private until lock.

---

# 14. Winning Slot Determination

Default winning rule:

CLOSEST WITHOUT GOING OVER.

The winning numerical estimate is the highest submitted estimate that is less than or equal to the correct answer.

Example:

Correct answer: 50

Estimates:

10

25

40

55

75

Winning estimate: 40

The estimate of 40 is the closest estimate that does not exceed the correct answer.

## 14.1 Exact Answer

If an estimate exactly matches the correct answer:

- That estimate is the winning slot.
- Exact answer bonuses apply.

## 14.2 ALL TOO HIGH

If all submitted estimates are greater than the correct answer:

- ALL TOO HIGH becomes the winning slot.
- Numerical estimate slots do not win.

If there are no eligible numerical guesses, handle the situation safely and clearly according to the game-state rules. The round must not crash or calculate an invalid winning slot.

---

# 15. Scoring Rules

Use the following default scoring system.

## 15.1 Winning Betting Markers

Each marker placed on the winning slot earns:

+1 point.

Each losing marker earns:

0 points.

No negative points.

## 15.2 Winning Estimate Owner Bonus

Each player whose numerical estimate occupies the winning estimate slot receives:

+1 point.

If multiple players submitted the same winning estimate, all players occupying that slot receive the bonus.

This bonus does not apply when ALL TOO HIGH is the winning slot.

The setter does not receive an estimate-owner bonus.

## 15.3 Exact Answer Bonus

A player who submitted an estimate exactly equal to the correct answer receives:

+1 additional point.

This bonus is awarded regardless of whether the player placed a betting marker on the slot, provided the exact estimate slot is the winning slot.

The exact estimate is automatically the winning estimate slot under Closest Without Going Over.

## 15.4 ALL TOO HIGH Scoring

If ALL TOO HIGH is the winning slot:

- Each marker placed on ALL TOO HIGH earns +1 point.
- There is no estimate-owner bonus.
- Exact answer bonus is not applicable.

## 15.5 Setter Scoring

The Question Setter:

- Does not guess.
- Does not bet.
- Does not receive bonuses.
- Does not receive penalties.

The setter's role is to provide the question for the round.

## 15.6 Score Calculation Example

Correct answer: 50

Estimates:

Player A: 25

Player B: 40

Player C: 40

Player D: 55

Player E: 50

Winning slot: 50

Player E:

- Winning estimate bonus: +1.
- Exact answer bonus: +1.
- Betting markers on 50: +1 per marker.

Player B and C:

- No estimate-owner bonus.
- Betting markers on losing slots: 0.

Player D:

- No estimate-owner bonus.
- Betting markers on losing slots: 0.

Players who bet on the exact answer slot receive +1 for each marker placed there.

The system must calculate all scores automatically.

## 15.7 Score Transparency

After the round:

Show:

- Correct answer.
- Unit.
- Winning slot.
- Players occupying the winning estimate slot.
- Betting markers on the winning slot.
- Points from betting markers.
- Estimate-owner bonus.
- Exact answer bonus.
- Total points gained this round.
- Updated leaderboard.

All calculations must be server-authoritative.

---

# 16. Round Results

Display:

- Question.
- Correct answer.
- Unit.
- Explanation.
- Source, if available.
- All guesses sorted ascending.
- Winning slot.
- Betting results.
- Points awarded.
- Updated leaderboard.

Make the results easy to understand.

Use a clear visual indication of the winning slot.

---

# 17. Game End

After the final round:

Display:

- Final leaderboard.
- Total points.
- Points gained per round.
- Number of winning estimate slots.
- Exact answer achievements.
- Betting marker performance, if appropriate.
- Game summary.

Allow the host to start a rematch.

A rematch should:

- Preserve the room where practical.
- Allow the same players to continue.
- Allow settings to be changed.
- Recalculate setter rotation.
- Reset round scores for the new game.
- Preserve optional game history.

---

# 18. Multiplayer Synchronization

All game phases must be synchronized between players.

Use server-authoritative state.

The server must control:

- Room membership.
- Player identity within the room.
- Player readiness.
- Setter rotation.
- Question approval.
- Guess submission.
- Guess locking.
- Guess reveal.
- Betting.
- Betting locking.
- Answer reveal.
- Winning slot.
- Scoring.
- Round transitions.
- Game completion.

The application must not rely on individual players' local browser state for authoritative scores or game decisions.

## 18.1 Reconnection

Support reconnection.

A player who disconnects temporarily should be able to reconnect to the same room.

Restore their relevant state:

- Player identity.
- Room.
- Current phase.
- Guess status.
- Bet status.
- Score.
- Game progress.

Do not expose private data during reconnect.

## 18.2 Host Transfer

If the host disconnects permanently or leaves:

- Transfer host responsibilities to another active player.
- Do not interrupt the game unnecessarily.
- Keep authoritative game state on the server.

## 18.3 Room Expiration

Provide a room expiration strategy.

Expired rooms should be cleaned up safely.

Document the strategy and limitations of the selected hosting service.

---

# 19. User Interface

Create an original, polished, modern party-game UI.

The UI should be:

- Responsive.
- Mobile-friendly.
- Desktop-friendly.
- Easy to understand.
- Accessible.
- Fast.
- Visually engaging.
- Suitable for friends playing together.

## 19.1 Main Screen

Display:

- Game logo.
- Create Room.
- Join Room.
- How to Play.
- Language selection.

## 19.2 Lobby

Display:

- Room code.
- Copy invitation link.
- Player list.
- Ready status.
- Host status.
- Game settings.
- Setter rotation.
- Start game.

## 19.3 Gameplay

Display:

- Round number.
- Current Question Setter.
- Question.
- Guessing phase.
- Locking status.
- Guess reveal.
- Betting phase.
- Betting markers.
- Answer reveal.
- Round score.

## 19.4 Leaderboard

Display:

- Player names.
- Current scores.
- Ranking.
- Score changes.

## 19.5 Visual Design

Create an original visual design.

Use a modern party-game aesthetic.

Avoid copying the original visual style, logos, typography, board layout, or illustrations of existing games.

---

# 20. Thai and English

Support both:

- Thai.
- English.

Language selection should be available from the main screen and settings.

The UI should not mix languages unintentionally.

AI questions should be generated in the selected game language.

Custom questions should support both languages where practical.

---

# 21. Technology Strategy

Choose a practical modern web stack.

Preferred approach:

- TypeScript.
- React.
- Vite or an appropriate modern web framework.
- Responsive UI.
- Realtime multiplayer service.
- Server-side game logic.
- Secure API.
- Database persistence.
- Free-tier deployment where practical.

Evaluate options such as Supabase and other free-tier services before committing to an architecture.

Do not assume that every free tier will support the project indefinitely.

Document:

- Hosting.
- Database.
- Realtime functionality.
- AI provider.
- Environment variables.
- Deployment.
- Free-tier limits.
- Potential costs.
- Local development.

Do not introduce paid dependencies without clearly explaining them.

---

# 22. AI Integration

AI is used to generate numerical questions.

AI generation should be structured and validated.

The AI provider must return structured data where practical.

Validate:

- Question text.
- Numeric answer.
- Unit.
- Category.
- Difficulty.
- Explanation.
- Source.
- Ambiguity.

Do not trust AI-generated answers blindly.

Questions should be reviewed by the setter before the round begins.

The correct answer must be kept private until reveal.

Use environment variables for API credentials.

Do not expose AI API keys in frontend code.

If AI is unavailable, use the fallback question bank.

---

# 23. Testing

Implement comprehensive testing.

## Core Tests

- Room creation.
- Joining rooms.
- Player roster.
- Ready status.
- Host.
- Round count.
- Setter rotation.
- Question approval.
- Question regeneration.
- Custom question.
- Guess submission.
- Guess editing.
- Guess locking.
- Simultaneous reveal.
- Guess sorting.
- Duplicate estimates.
- ALL TOO HIGH.
- Betting markers.
- Betting validation.
- Betting locking.
- Closest Without Going Over.
- Exact answer.
- ALL TOO HIGH winning logic.
- Scoring.
- Estimate-owner bonus.
- Exact answer bonus.
- Setter exclusion.
- Leaderboard.
- Rematch.

## Multiplayer Tests

- Reconnection.
- Host transfer.
- Room expiration.
- Synchronization.
- Concurrent submissions.
- Duplicate actions.
- Unauthorized actions.

## Security Tests

- Correct answer privacy.
- API validation.
- Unauthorized room access.
- Invalid player actions.
- Betting manipulation.
- Score manipulation.
- Setter restrictions.
- Server-authoritative state.

## UI Tests

- Desktop.
- Mobile.
- Thai.
- English.
- Lobby.
- Gameplay.
- Betting.
- Results.
- Leaderboard.

---

# 24. Acceptance Criteria

The project is accepted when:

- The application can be run locally.
- Players can create a private room.
- Players can join using a room code or invitation link.
- The lobby works.
- The setter rotation works.
- The round count is configurable.
- AI mode works.
- Custom mode works.
- The setter can approve or regenerate AI questions.
- Correct answers are hidden from other players before reveal.
- Players can submit guesses.
- Guesses are private before reveal.
- Guess locking works.
- Guesses are revealed simultaneously.
- Duplicate guesses are merged.
- ALL TOO HIGH is available.
- Betting works.
- Betting restrictions work.
- The winning slot is determined correctly.
- Scoring is correct.
- The setter is excluded from guessing and betting.
- The leaderboard works.
- Rematch works.
- Reconnection works.
- Multiplayer state is synchronized.
- Thai and English are supported.
- Responsive UI works.
- Tests pass.
- Documentation is complete.
- Deployment instructions are provided.

---

# 25. Final Development Instructions

Before implementation:

1. Inspect the existing project directory.
2. Read `CLAUDE.md`.
3. Read this specification completely.
4. Identify the existing codebase and dependencies.
5. Create a development plan.

During implementation:

- Work incrementally.
- Implement real functionality.
- Test features.
- Preserve existing working code.
- Do not silently remove requirements.
- Document major architectural decisions.
- Keep the project maintainable.

Before completion:

- Run all tests.
- Fix failures.
- Review security.
- Review scoring.
- Review multiplayer synchronization.
- Review responsive UI.
- Verify acceptance criteria.
- Document how to run and deploy.

Do not declare the project complete until the acceptance criteria have been verified.

---

# 26. Autonomous Development and Delivery Requirements

The project is expected to be developed with minimal user supervision.

The developer agent should independently implement and verify all feasible requirements without repeatedly requesting routine decisions from the user.

## Required Delivery

The final deliverable must include:

1. Fully implemented application.
2. Working local development environment.
3. Working core multiplayer gameplay.
4. AI and Custom question modes.
5. Verified scoring and betting logic.
6. Automated test suite.
7. Production build.
8. Responsive user interface.
9. Security and privacy review.
10. Complete setup documentation.
11. Deployment guide.
12. Progress and outstanding-issues report.

## External Dependencies

If an external API, account, credential, or service is unavailable:

- Do not fabricate integration results.
- Do not expose secrets.
- Implement a safe fallback where possible.
- Continue all independent development tasks.
- Clearly document the remaining dependency.

## Completion Standard

A feature is not complete simply because its interface exists.

It must be implemented, tested, and verified.

The application must be tested through a complete game session involving multiple players, including guessing, betting, answer reveal, scoring, and final leaderboard.

Any unverified requirement must be explicitly identified in the final report.