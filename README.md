# pell-mell
Vibe-coded game based upon The Poky Little Puppy

The [beloved book](https://en.wikipedia.org/wiki/The_Poky_Little_Puppy) admits a different reading.

- Mother sends her puppies to bed hungry.
- Mother goes to sleep without knowing where one of them is.
- When the others sneak out to make things right, Mother is watching.
- Mother teases the poky one for missing the shortcake she gave away.

In this world, our Poky Little Puppy must battle for his strange mother's love.
He goes backwards through the story, seeking a simpler time when his mother loved him.

Play it on a phone at https://rhysu.github.io/pell-mell/.
On a computer, press W, A, D, and Space, or the arrow keys.

Start anywhere in the story:

- [Level 1: Strawberry shortcake](https://rhysu.github.io/pell-mell/?level=1)
- [Level 2: Chocolate custard](https://rhysu.github.io/pell-mell/?level=2)
- [Level 3: Rice pudding](https://rhysu.github.io/pell-mell/?level=3)
- [Final fight: Mother](https://rhysu.github.io/pell-mell/?level=4)

## Test

Run the tests:

```sh
npm install
npx playwright install chromium firefox
npm test
npm run smoke
```

Add `?god` to take hits without harm.
Add `?boss` to start at the boss.
Change `level=1` in the address to pick a level. Mother is level 4.
Add `music=0` or `effects=0` to mute either. Each goes up to 100.
Change `lives=3` to play with 1 to 9 lives.
A bad value falls back to its default.

Press Copy run at the end of a run and save the text in `test/runs/` to keep it as a test.
Run `npm run record` after a deliberate change to the rules.

Run `npm run bots` to play 100 games with each bot and report on balance.
Add a count for more, as in `npm run bots 1000`, and then a level, as in `npm run bots 100 2`.

Run `npm start` to serve the game at http://localhost:8123/pell-mell/.

GitHub Actions stamps the build ID and publishes `main` once its tests pass.
Commit `index.html` unstamped.

## Trademarks

Pell-mell is an unofficial parody of The Poky Little Puppy.
Penguin Random House LLC owns the book and the Golden Books marks.
It neither made nor endorses this game.

## License

The code is under the Mozilla Public License 2.0.
All rights are reserved in the art, story text, and design.
See `LICENSE` for what falls where.
