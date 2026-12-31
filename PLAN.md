# Pell-mell Plan

Build the game in `DESIGN.md` through six milestones.
End each milestone with something to judge on a Samsung Galaxy S25.

## Milestones

1. **Walk.** Build the camera, turning, forward movement, and paw prints. Check the frame rate.
2. **Fight.** Add auto-fire, the grass snake, the grasshopper, the damage bar, and Pokiness. Settle feel here.
3. **Level 1.** Add the six stretches, the sibling boss, lives, and restarts.
4. **Levels as data.** Add levels 2 and 3 with their enemies and bosses.
5. **Mother.** Add her fight and the ending.
6. **Release.** Add art and sound. Make the repository public.

Use placeholder shapes until Release.
Have a lawyer read the design before producing art, and the game before release.

Serve the game from a local machine over Wi-Fi until the repository is public.
GitHub Pages needs a paid plan while it is private.

## Foundations

Build these from the first milestone, since automated play testing depends on them:

- Keep game logic apart from rendering.
- Advance the logic by a fixed time step.
- Seed all randomness.

## Automated Play Testing

Start once feel is settled.

**Bots** play thousands of runs under `node --test`, without a browser.
Report level length, deaths by cause, and Pokiness use.
Use three bots to expose dominant strategies:

- The runner heads for the goal and ignores enemies.
- The turret stands still and shoots.
- The dodger avoids every shot.

**Replays** of real runs become regression tests.
Record the seed and the inputs. Play them back and compare the outcome.
Record them again after a deliberate change to the rules.

**A smoke test** loads the game in a browser at the phone's screen size, using a tool such as Playwright.
It catches broken loading and input.

Bots find broken balance, not fun. Judge fun by hand.
