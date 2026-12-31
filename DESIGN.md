# Pell-mell Design

Pell-mell is an edgy bullet hell parody of The Poky Little Puppy.
Play it on a phone held portrait.
Every section but Proposals records decisions.

## Premise

Read the original story in a dark tone, with Mother vengeful and neglectful:

- She loses a child nightly. She sends four to bed with the fifth still out and never asks where he is.
- Nobody watches the fence. Five puppies tunnel into the wide, wide world, repeatedly.
- She denies her puppies dinner for three straight days. It is waiting for them, yet she sends them straight to bed. They get no other meals.
- She keeps score on dessert, not safety. Her complaint is the holes, never the danger.
- The signs escalate from a rule to a louder rule to collective hostage terms.
- She lies in wait. The siblings sneak out to fill the hole and find her watching.
- Her revenge is petty. She serves every crumb before the poky one gets home, then says what a pity.
- He is locked out. The hole is filled, so he squeezes through a gap in the fence.

## Structure

Open on the final sign from the book:

> No desserts ever unless puppies never dig holes under this fence again!

Play three levels backwards through the story, then fight Mother.
Go through the fence between sections.
Give each level about two minutes of play and a one-minute boss fight.
Give the fight with Mother two minutes.
End each level on its dessert.

| Level | Dessert | Enemies | End boss | Alert |
| --- | --- | --- | --- | --- |
| 1 | Strawberry shortcake | Grass snake, grasshopper | One puppy | Sight |
| 2 | Chocolate custard | Black spider, hop-toad | One puppy | Hearing |
| 3 | Rice pudding | Fuzzy caterpillar, green lizard | Two puppies at once | Smell |

Every level follows the path the puppies take each day:

1. Under the fence
2. Through the meadow
3. Down the road
4. Over the bridge
5. Across the green grass
6. Up the hill

## Play

Follow the Poky Little Puppy from behind with a low camera, almost like the World Map of FF7.
Keep the controls very minimal: left, right, forward, Poky, and fire.
Put the UI at the bottom of the screen to avoid obscuring the action.
Make spinning around to bear on an enemy an important play element.
Fire shots out of the puppy's body, like an old Gradius enemy.

The Poky button spends Pokiness, a power that slows down time.
Pokiness charges as the puppy takes hits, like FF7's Limit gauge.

Give the puppy a continuous damage bar, like Street Fighter 2, that empties in roughly five hits.
Give the player three lives. Resume at the beginning of the level after losing one.

Alert the player to danger with a notification, like a ! above a head.
Base each alert on the sense the puppy uses in the story: "I see something!", "I hear something!", "I smell something!"
Do not quote the lines.

## Enemies

Base the enemies on the creatures seen going up and down the hill.

The puppy bosses fight with weapons based on the level's dessert.
They push the Poky Little Puppy around, use blankets, and so on.

Mother is the final boss.
Her weapon is love.
As the fight starts, the puppy realizes that he needs her love.
He must shoot her before she will taunt him with hearts.
He must navigate her bullet hell to collect three of them.
Often, he must take damage to charge Pokiness, then slow her enough to collect them.

Once he defeats her, the game ends with him still feeling sorry for himself.

## Artwork

Keep the artwork in the spirit of the original story and clearly recognizable.
Make it edgy enough to be clearly parody, not infringement.

## Technology

Build a no-install web game that loads straight from GitHub:

- Host on GitHub Pages. Make the repository public when the game is done.
- Render a perspective view with WebGL and flat sprites. Keep a copy of three.js in the repository.
- Use no build step. Serve plain HTML and JavaScript modules as committed.
- Support current iPhone Safari and Android Chrome. Test on a Samsung Galaxy S25.
- Make sound optional. Save nothing.

## Proposals

- Turn with left and right. Fire straight ahead, so aiming means turning.
- Send enemies from behind as well as ahead, so spinning matters.
- Slow everything except the puppy while Pokiness lasts.
- Draw the alerts as an eye, an ear, and a nose. Point each toward the danger.
- Fight each puppy boss at the top of the hill. Win the dessert.
- Make the four puppy bosses the four siblings.
- Show the book's earlier signs at the fence as the story rewinds.
- Describe levels as data. Share one path and one engine among them.
