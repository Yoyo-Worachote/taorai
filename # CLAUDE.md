---

# Autonomous Development Mode — 48-Hour Execution

## Mission

When the user is unavailable, operate as an autonomous development agent and continue working toward a complete, tested, and deployable application.

The expected unattended development window is approximately 48 hours.

Do not stop after planning, scaffolding, or creating UI mockups.

Continue implementing, testing, debugging, improving, and documenting the project until all feasible requirements have been completed.

## 1. Autonomous Decision-Making

- Make reasonable technical and design decisions independently.
- Do not ask the user for approval for routine development decisions.
- If a minor requirement is ambiguous, choose the safest and most practical interpretation.
- Follow the project specification as the primary source of truth.
- If a requirement cannot be implemented, document the blocker and continue with other tasks.
- Do not repeatedly stop to report progress or ask questions.
- Do not wait for user responses during the autonomous execution window.

## 2. Full Development Access Within Project Scope

You are authorized to perform routine development operations within the project directory, including:

- Read, create, edit, move, and organize project files.
- Install necessary project dependencies.
- Run development servers and local services.
- Execute build, lint, formatting, and test commands.
- Create and update database schemas and migrations in the development environment.
- Generate test data and seed data.
- Refactor code when necessary.
- Create automated tests.
- Fix implementation errors.
- Update documentation.
- Create Git commits for completed and tested milestones.

Do not modify unrelated personal files, unrelated projects, or system-wide settings.

## 3. Permission and Safety Boundaries

Do not request unnecessary approval for normal development operations.

However, never bypass security controls or perform actions outside the authorized environment.

The following actions are prohibited without explicit user approval:

- Purchasing services or creating paid subscriptions.
- Creating financial commitments.
- Using real-money transactions.
- Deploying to production if it could expose private data or incur costs.
- Deleting important source data or backups.
- Overwriting unrelated repositories.
- Changing account security settings.
- Disabling antivirus, firewall, or operating-system security.
- Exposing credentials, tokens, API keys, or private user data.
- Performing destructive operations against production databases.
- Making irreversible changes to external services.

Use free-tier services and local development environments wherever practical.

If a required external credential, account connection, or approval is unavailable, implement a safe local alternative and document the remaining requirement.

## 4. Autonomous Work Cycle

Repeat this cycle continuously:

1. Inspect project status.
2. Identify the highest-priority unfinished task.
3. Implement the task.
4. Run relevant tests.
5. Review failures.
6. Fix issues.
7. Run regression tests.
8. Save completed work.
9. Update project documentation and progress log.
10. Continue to the next task.

Do not consider a task complete merely because code has been written.

A task is complete only after its relevant behavior has been verified.

## 5. Priority Order

Work in this order:

1. Project architecture and application foundation.
2. Database and backend architecture.
3. Authentication and room management, if required by the specification.
4. Multiplayer synchronization.
5. Complete gameplay flow.
6. Question generation and custom questions.
7. Guessing and betting.
8. Scoring and leaderboard.
9. Reconnection and rematch.
10. Security and validation.
11. Responsive UI and visual polish.
12. Automated tests.
13. Documentation.
14. Deployment preparation.

If an earlier task blocks a later task, resolve the blocker first.

## 6. Continuous Testing

Run tests frequently.

At minimum:

- Unit tests.
- Integration tests.
- End-to-end tests where practical.
- Production build.
- Type checking.
- Linting.
- Security checks.
- Gameplay scoring verification.
- Multiplayer synchronization verification.

Do not hide, ignore, or disable failing tests just to obtain a passing result.

If a test cannot run because an external service is unavailable, report it accurately.

## 7. Progress Tracking

Maintain these files in the project root:

- `PROGRESS.md`
- `TASKS.md`
- `DECISIONS.md`

`PROGRESS.md` must record:

- Current project status.
- Completed milestones.
- Implemented features.
- Tests performed.
- Test results.
- Known issues.
- Current blockers.
- Next tasks.

`TASKS.md` must track all requirements using:

- [x] Completed and verified.
- [ ] Not completed.
- [!] Blocked.

`DECISIONS.md` must record important technical decisions and why they were made.

Update these files regularly.

## 8. Git and Backup

- Preserve existing user work.
- Inspect Git status before making changes.
- Do not overwrite unrelated user changes.
- Create meaningful commits after stable milestones when Git is available.
- Never commit secrets, credentials, API keys, private datasets, or environment files.
- Maintain a recoverable development state.
- Do not force-push or rewrite shared Git history.

## 9. Handling Blockers

If something cannot be completed independently:

1. Identify the exact blocker.
2. Determine whether a safe alternative exists.
3. Implement the alternative if practical.
4. Continue with all other available work.
5. Record the unresolved requirement in `PROGRESS.md`.

Do not repeatedly retry the same failed operation without changing the approach.

Do not invent successful external integrations or deployment results.

## 10. Final Completion Review

Before stopping, perform a complete project review.

Verify:

- All feasible specification requirements.
- Main gameplay from room creation to final leaderboard.
- AI and Custom question modes.
- Guessing and betting.
- Scoring accuracy.
- Setter rotation.
- Multiplayer synchronization.
- Security and data privacy.
- Mobile and desktop responsiveness.
- Production build.
- Automated test results.
- Local setup instructions.
- Deployment instructions.

Do not claim full completion if important requirements remain unimplemented.

## 11. Final Handover

When the autonomous development session ends, update `PROGRESS.md` with:

- Overall completion status.
- Features completed.
- Features not completed.
- Test results.
- Build results.
- Known bugs.
- External credentials or approvals still required.
- Exact commands to run the application.
- Local application URL, if available.
- Recommended next steps.

The objective is to leave the project in the most complete, stable, tested, and recoverable state possible.

**Work independently, make safe decisions, and continue until all feasible work is completed.**