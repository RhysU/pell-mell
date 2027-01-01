# Pell-mell Agents

Read `DESIGN.md` for what the game is and `README.md` for how to run it.

## Changes

- Make one change per pull request. Squash and merge it once the tests are green.
- Update `DESIGN.md` in the same pull request when the game departs from it.
- Note what players will notice in `CHANGELOG.md`, under Unreleased.
- Publish by merging. GitHub Actions publishes `main` only when its tests pass.

## Logic

Replays and bots depend on these:

- Keep three.js and browser code out of `src/logic/`.
- Advance the logic by a fixed time step.
- Seed all randomness.

## Checks

- Add or update a test with each change in behavior.
- Run the smoke tests in Chromium and Firefox. Run Firefox under `xvfb-run -a` without a display.
- Compare before and after pictures of any visual change, at phone size. Show them to Rhys.
- Run the bots before and after any change to balance, and report both in the pull request.
  The competent bot must win 90 of 100 games on each level, and the typist 75.
- Run `npm run record` only after a deliberate change to the rules.
- Leave fun to Rhys, who plays in Firefox on an Android phone. Bots find broken balance, not fun.

## Words

- Check the story's words in the game against the book. Ask Rhys before departing from them.
- Write terse, plain, imperative prose, one sentence to a line.
- Keep comments short and few.
