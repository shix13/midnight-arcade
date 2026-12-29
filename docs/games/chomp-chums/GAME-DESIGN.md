# Chomp Chums: audit and game design

The audit in `../chomp-chums-audit/AUDIT-REPORT.html` describes the fourth version (`../chomp-chums-v4-backup`). What changed after it is under Fifth version, below.

## Fifth version

**The twist in the rules.** Thirteen levels put a villain in the line-up. Pack the villain and one neighbour of the same size walks free. It turns the premise over: the perfect fit is also how someone is saved. Boards are unchanged and the old solution still wins, so older saves hold.

| Villain | Levels | Extra rule |
|---|---|---|
| Alderman Grist, who forged the lottery | 17, 18, 19, 20, 22, 23, 24 | Cannot be chopped |
| The Bellwether, the first Packer | 30, 31, 32, 33, 34, 35 | Cannot be chopped, will not touch the last-wish couple |

**The twist in the story.** Grist wrote Pip's name, and Mama swapped it for her own. Grist's daughter Wisp exposes Grist and dies by Grist's hand. The bell is rung by Mama's father, Hesper. The Maw is Hesper's little sister Lull, left in a gap one square wide sixty years ago.

| New chapter | Plays before level |
|---|---|
| Small Hands (hero origin) | 4 |
| The Hat | 17 |
| His Only Daughter | 22 |
| The Hand on the Rope | 30 |
| The Last Square of All | 35 |
| Straight Back (fourth ending) | after 36, with 8 lives spared |

**Landing page.** Innocent, and made of the game itself: live Butterwick, the same blocks and faces, no teeth and no blood. It is playable: the family is a perfect fit for the picnic blanket, which is the whole game told kindly.

**Phones.** On small screens the lid folds and the camera looks further down, so the board gets the room. Speech becomes a subtitle. Sideways, the buttons move to the thumb.

**Speed.** Static parts are baked per object and board tiles are instanced. The check for a chop that made a level unwinnable is spread over frames.

## Audit of the first version

| # | Severity | Problem | Now |
|---|---|---|---|
| 1 | Critical | 212 of the 398 possible first chops (53.3%) made the level unwinnable, with no warning | Every chop is checked, with a one-tap "Undo the chop" |
| 2 | Critical | Pressing C (or Chop with a second finger) mid-drag froze the board until reload | Fixed |
| 3 | High | Hint said "This one goes here" on boards that could not be won | Hint solves the real board |
| 4 | High | A win was saved about 8 seconds late, so closing during the animation lost it | Saved the moment the board is full |
| 5 | High | Chopping a gut-linked chum deleted the "side by side" rule | Linked chums cannot be cut |
| 6 | Medium | Tapping a placed chum on a phone moved it a square | A tap comforts, a drag moves |
| 7 | Medium | Ghost textures were never freed | No growth over repeated reloads |
| 8 | Medium | Gut physics ran faster on 120 and 144 Hz screens | Fixed time step |
| 9 | Low | Ctrl+H and other browser shortcuts triggered game keys | Ignored |
| 10 | Low | The sound setting was forgotten on reload | Saved |
| 11 | Design | One environment, no story, no progression, nothing to earn | See below |
| 12 | Design | No keyboard play, no content control | Keyboard play and a petals mode |

## Direction

**The premise.** The Maw must be filled to the last square, or it fills the gap from the nursery. That is why every level is a perfect-fit puzzle.

**Why players care.** Each level is about two named people who love each other. They hold hands while they wait, reach for each other when one is lifted, scream when the other is cut and say goodbye before the chomp. Pip, your little sister, watches every meal.

**The choice that matters.** Each level's last wish is to let those two die touching. It is the optional, harder solution, and 28 of them unlock an ending where both siblings live. So does sparing 8 lives, at a different price.

**The losses.** Mama ends island one, Papa ends island two, Bo falls just before the end, and the last square is exactly the size of Pip.

## Islands

| Island | Acts | New mechanics | Gore |
|---|---|---|---|
| Butterwick | Morning, Golden hour, The last night | Chopping, molars, bones, guts, sleepers | Blood and stray eyeballs, then hanging guts |
| Mournfrost | Snowfall, Whiteout, Red aurora | Ice, bombs and cracked molars | Open wounds, hands, hearts, lungs, visible ribs |
| The Gullet | The throat, The stomach, The heart | Blood squares, everything combined, Pip last | Missing eyes, spines, brains, severed faces |

Gore climbs through nine steps, one every four levels.

## Storybook

- **18 chapters**, each page with its own staging, camera move and sound cues, most with weather.
- **One theme, Pip's lullaby**, returns in every mood: a music box for safety, cello for grief, piano and violin for goodbyes, horns for the monster, full ensemble for the ending.
- **The landing page lies, quietly:** it teaches fitting everybody in as a picnic game, and the story shows what that really means.
- **Silence is used on purpose:** the music stops just before each great bite.
- **Every level opens on a painting of its couple.** The same painting comes back faded, as a memory, once they are gone.

## Rewards

- **Stars:** fed, no hint, last wish (108 in total).
- **Keepsakes:** one per level, each with a note, a backstory and a hidden last line. Nine origins sit beside them.
- **Tears:** earned from stars, chests and deeds, spent on cleavers, hats for Pip and soul styles.
- **Chests:** every fourth level, with items that cannot be bought.
- **Badges and ranks:** 24 badges, 7 ranks.
- **Endings:** four, all replayable from the Satchel.

There are no timers, lives, streaks to lose or payments. The pull is "one more level" and "I can save them".

## Levels

### Butterwick

| # | Title | The two | Board | Chops | In play |
|---|---|---|---|---|---|
| 1 | The oldest go first | Nan and Grump | 3x3 | 0 | packing |
| 2 | Bread for tomorrow | Crumb and Dough | 4x4 | 0 | packing |
| 3 | Too big to fit | Bram and Isla | 4x3 | 1 | packing |
| 4 | No lessons today | Miss Fig and Button | 4x4 | 1 | molars |
| 5 | Bones and all | Mags and Tuck | 5x4 | 1 | bones |
| 6 | Joined | Pia and Mia | 5x4 | 0 | guts |
| 7 | The wedding was Sunday | Juniper and Hollis | 5x5 | 2 | molars, bones |
| 8 | Let him sleep | Dov and Sonny | 5x4 | 1 | sleeper |
| 9 | Forty-four letters | Wren and Alder | 5x5 | 1 | molars, bones, guts |
| 10 | The good dog | Moss and Biscuit | 5x5 | 2 | molars, bones |
| 11 | Aunt Plum does not cry | Plum and Oggy | 6x5 | 1 | bones, guts, sleeper |
| 12 | Mama | Mama and Auntie Bee | 6x6 | 2 | molars, bones, guts, sleeper |

### Mournfrost

| # | Title | The two | Board | Chops | In play |
|---|---|---|---|---|---|
| 13 | Body heat | Sleet and Kettle | 4x4 | 0 | ice |
| 14 | Nine fingers | Marn and Nib | 5x4 | 1 | bones, ice |
| 15 | Don’t let go | Fen and Tarn | 5x5 | 1 | guts, ice |
| 16 | Powder | Cinder and Dot | 4x4 | 0 | bomb |
| 17 | The choir of two | Aria and Bassett | 5x5 | 1 | molars, ice, bomb |
| 18 | They are still down there | Oke and Vell | 5x5 | 2 | bones, ice |
| 19 | Papa | Halla and Gus | 6x5 | 1 | guts, ice, bomb |
| 20 | Lullaby for a loud night | Umma and Pell | 6x5 | 1 | molars, bones, sleeper, ice |
| 21 | Snow on the veil | Ivo and Liss | 6x5 | 2 | bones, guts, ice |
| 22 | Triage | Doctor Sall and Perrin | 6x5 | 3 | molars, bones, ice |
| 23 | Everyone who knew your name | Brisk and Lally | 6x6 | 2 | molars, bones, sleeper, ice, bomb |
| 24 | Papa’s last walk | Papa and Old Nils | 6x6 | 2 | molars, bones, guts, ice, bomb |

### The Gullet

| # | Title | The two | Board | Chops | In play |
|---|---|---|---|---|---|
| 25 | What’s left of Noor | Noor and Kit | 4x4 | 1 | blood |
| 26 | Milk teeth | Mother Agg and Nine | 5x4 | 1 | bones, blood |
| 27 | Inside out | Gorran and Mell | 5x5 | 2 | molars, bones, blood |
| 28 | One spine | Ash and Ember | 5x5 | 1 | guts, blood |
| 29 | Names on the wall | Scribe and Quill | 6x5 | 2 | molars, bones, blood |
| 30 | Sleep through it | Hana and Lolo | 6x5 | 2 | bones, sleeper, blood |
| 31 | Bo | Lark and Wick | 6x5 | 2 | bones, bomb, blood |
| 32 | Acid rain | Soot and Pearl | 6x5 | 1 | ice, bomb, blood |
| 33 | The long chew | Tamsin and Rue | 6x6 | 3 | molars, bones, blood |
| 34 | Nothing wasted | Corin and Maud | 6x6 | 2 | molars, bones, guts, bomb, blood |
| 35 | Brother | Bo and Sister Vow | 6x6 | 3 | molars, bones, sleeper, bomb, blood |
| 36 | One square left | Hush and Moth | 7x6 | 2 | molars, bones, guts, ice, blood, Pip |
