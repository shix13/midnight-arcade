CHOMP CHUMS
A tragic, gory block puzzle: 3 islands, 36 levels, 3 villains, 4 endings.

HOW TO START
Unzip, then double-click index.html. It opens in any modern browser.
No internet needed. Keep the lib, js, css, assets and icons folders next to index.html.

THE STORY
The Maw must be filled to the last square, or it fills the gap with the island's children.
You are the Packer, the one who makes your neighbours fit. Your little sister Pip is watching.
In the middle and last chapters you find out who has been choosing the names, and who rings the bell.

THE LANDING PAGE IS A TOY
Drag or tap the family onto the picnic blanket until everybody fits. It changes no progress.

HOW TO PLAY
- Drag every chum into the mouth until no square is left empty.
- Tap a chum without dragging to comfort it.
- Too big? Press Chop, aim along the dashed line and slice. On a phone, tap once to aim, again to slice.
- Each level has a last wish: two chums who want to end up touching.
- 28 last wishes open one hidden ending; 8 spared lives open another.

THE TWIST: FEED THE VILLAIN
13 levels have a villain in the line-up (marked on the map).
- Pack the villain, and one glowing neighbour of the same size stays out and lives.
- Only someone whole can walk away: never the two in the last wish, a bomb, a sleeper or anyone joined by guts.
- Villains cannot be chopped. The Bellwether also refuses to lie beside the two in the last wish.
- Ignoring the villain and packing everyone still wins the level.

ON A PHONE
Works upright and on its side. A dragged chum rides above your finger and snaps to the nearest square it fits.
Chop: tap once to aim, then tap again or press Slice. Undo also undoes Restart.
An unfinished level is kept if the page closes.

PIECES AND SQUARES
Molar          never usable
Bone           cannot be cut
Guts           the two must sit side by side and cannot be cut
Sleeper        woken only by a chop or a blast
Ice            melts when two neighbouring squares are full
Cracked molar  broken by a bomb chum set down beside it
Blood square   only takes a chum that has been chopped
Pip            goes last

KEYS
Arrows pick a chum (or move the one you hold), Enter lifts and drops, C chop (then up/down changes
the cut), Z undo, R restart, H hint, Esc cancels.

REWARDS
Up to 3 stars a level (fed, no hint, last wish), 13 lives to spare, tears to spend in the Wardrobe,
a chest every 4 levels and 24 badges in four metals, some with an item you cannot buy.
36 keepsakes, each with a backstory and a last line that only a granted wish reveals.
9 origins (6 heroes, 3 villains) in Satchel > Keepsakes, opening part by part as you play.

THE STORYBOOK
The story is 18 painted, animated chapters. Tap, click or press Enter to turn a page. Skip leaves the chapter.
Replay chapters you have lived from Satchel > Story.
To read every chapter without playing, add #storybook to the end of the address:
  index.html#storybook     (or just open storybook.html)
That preview does not change your progress.

SETTINGS
Sound, music, gore (full or petals), motion, graphics quality, erase progress.

PUT IT ONLINE
Upload index.html with the lib, js, css, assets and icons folders to any static web host. No server or accounts needed.

WHAT IT STORES
Progress and settings, in your own browser only. Nothing is sent anywhere by the game.
Players of the first version get 2 tears for each level they had finished.

CHANGE IT
js/story.js            chapters, dialogue and the one-line keepsake notes
js/lore.js             origins, keepsake backstories and what the villains say
js/badges.js           the engraving on each badge
level-maker/twist.js   which levels have a villain. After editing: node twist.js, then node verify.js
                       (node make.js runs it for you)
js/book/shots.js       what is drawn, moves and sounds on each page of the story (one entry per line of text)
js/cast.js             names, colours and costumes
js/rewards.js          prices, chests, deeds, wishes needed for the third ending
js/gfx/worlds.js       the nine environments
js/rules.js            puzzle rules, shared by game, hints and level maker
level-maker/spec.js    one row per level. After editing:
                         cd level-maker
                         node make.js        (or "node make.js 7" for one level)
                         node verify.js
GAME-DESIGN.md         the audit, the plan and the level list

ICONS
icons/icon.svg is the master. icon-small.svg is the simplified cut for 32px and below.
favicon.ico works as a Windows shortcut icon. app-store-1024.png is square and opaque, for stores.

CONTENT NOTE
Blood, organs, dismemberment, mutilation, death of parents and children, betrayal by adults, grief and self-sacrifice.
For players 16 and over (a suggested rating, not an official one). The game asks before the story first starts. Petals mode softens the gore but keeps the story.

CREDITS
Landing page and portraits: the game's own 3D assets. Medals: original models, path-traced in Blender Cycles,
lit with the studio environment map that ships with Blender (Greg Zaal, HDRI Haven, CC0).
Three.js r159 (MIT licence). Fonts: Lilita One and Nunito (SIL Open Font License).
Storybook fonts: Almendra and Grenze Gotisch (SIL Open Font License).
Licence texts are in the lib folder.
Music: original score. Sound effects: synthesised for this game.
Instrument recordings used to render the score and some effects: the tonejs-instrument-*-mp3
packages (version as published on npm; repository github.com/Makefully-Studios/tonejs-instruments).
Each package states that its samples come "from a variety of public domain sources" and licenses
them CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/). Changes made here: retuned, edited and mixed.
The packages do not ship their list of original recordists; check the repository before a commercial release.
Keep this credit if you publish the game.
