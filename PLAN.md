# Pell-mell Plan

Build the game in `DESIGN.md` through eight milestones.
End each milestone with something to judge on a Samsung Galaxy S25.
Serve each milestone from GitHub Pages, so each is public.

Have a lawyer read the design now, since it is already public.
Have the lawyer read the game before Release.

## Milestones

1. **Walk.** Build the camera, slide controls, turning, forward movement, the corridor, and paw prints.
   Handle the phone: multitouch, blocked browser gestures, and automatic pause.
   Show a build ID on screen to catch stale caches.
   Add the smoke test and continuous integration.
   - Pass at 30 frames per second with 300 shots on screen.
2. **Fight.** Add auto-fire, the grass snake, the grasshopper, the damage bar, Pokiness, and alerts.
   Add replays, and god mode with `?god`. Settle feel here.
   - Pass when Rhys calls the feel settled and a replay repeats exactly.
3. **Level 1.** Drive the level from data. Add the opening sign, six stretches, the sibling boss, lives, the boss checkpoint, and restarts.
   Show progress in a bar at the top that names each stretch and becomes the boss's health bar.
   Pick a level with `level=` in the address. Mother is level 4.
   Start at a level's boss with `?boss`.
   Add the bots.
   - Pass when the level runs just under two minutes and the competent bot finishes it.
4. **Art trial.** Finish the art for one stretch of level 1.
   - Pass when the frame rate holds and shots stay easy to see.
5. **Level 2.** Add its data, enemies, boss, and fence sign.
   - Pass on the same bar as level 1.
6. **Level 3.** Add its data, enemies, boss pair, and fence sign.
   - Pass on the same bar as level 1, plus 15 seconds for its longer boss fight.
7. **Mother.** Add her fight, her signs, the love meter, and the ending.
   - Pass when the fight runs about one minute and the competent bot collects three hearts.
8. **Release.** Finish the art and sound.
   - Pass when the lawyer clears the game and it plays through on the S25.

Draw the art for each milestone as it is built. Keep the sprites in `art/`.

## To Do

- Tell the player why the game runs backwards.
  The story ends at its harshest. Each level wins back a dessert as Mother's signs soften.
  Mother waits before it all began, as the cause.
- Add a title screen, perhaps with a bot at play behind it.

## Reproducible Logic

Build these from Walk, since automated play testing depends on them:

- Keep three.js and browser code out of the game logic.
- Advance the logic by a fixed time step.
- Seed all randomness.
- Record the inputs at each tick.
- Check the game state along the way, not only at the end.

## Automated Play Testing

Run every test in continuous integration on each pull request.

**A smoke test** loads the game in a browser at the phone's screen size, using a tool such as Playwright.
It catches broken loading and input.

**Replays** of real runs become regression tests.
Play back the seed and inputs, then compare the state.
Record them again after a deliberate change to the rules.

**Bots** play many runs under `node --test`, without a browser.
Report level length, deaths by cause, and Pokiness use.

- The runner heads for the goal and ignores enemies.
- The turret stands still and shoots.
- The dodger avoids every shot.
- The competent bot aims, dodges, and spends Pokiness. It must finish bosses and Mother.
- The typist plays like the competent bot, but taps keys.

The first three expose dominant strategies. The others prove that the game can be won, by thumb and by key.
Run thousands of games when tuning balance.
Run 100 on each pull request.

Bots find broken balance, not fun. Judge fun by hand.

## Assets

Draw these:

- The puppy, his four siblings, and Mother's shadow
- The grass snake, grasshopper, black spider, hop-toad, fuzzy caterpillar, and green lizard
- The six stretches of the path
- The fence and its signs
- Strawberries, whipped cream, custard, rice pudding, bowls, and blankets
- Shots, webs, bristles, and paw prints
- The eye, ear, and nose alerts
- The controls, damage bar, level bar, Pokiness meter, hearts, and love meter
- The quilt and the empty bowl

Make these sounds:

- Shots, hits, and kills
- One alert for each sense
- Pokiness starting and ending
- Each boss weapon
- A heart collected
- Music for the levels and Mother, then a lullaby for the ending
