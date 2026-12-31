# pell-mell
Vibe-coded game based upon The Poky Little Puppy

## Test

Run the tests:

```sh
npm install
npx playwright install chromium
npm test
npm run smoke
```

Check the frame rate on the phone at https://rhysu.github.io/pell-mell/?shots=300.

Add `?god` to take hits without harm. Such a run never ends, so it offers no replay.

Press Copy run at the end of a run and save the text in `test/runs/` to keep it as a test.
Run `npm run record` after a deliberate change to the rules.

Run `npm run stamp` before committing, so a plain reload fetches the new build.
