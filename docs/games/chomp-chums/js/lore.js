/*
  What the keepsakes remember: where the heroes and villains came from, and the story behind every keepsake.
  Edit freely: no code depends on the wording.

  ORIGINS   kind hero or villain. Each part opens when the level in `at` (counted from 1) has been won.
            at 0 is open from the start. 'end' opens after any ending.
  KEPT      one per level, in order: [the backstory, what only a granted last wish lets you read]
  VILLAINS  what they say in a level, and what the game says about them.
*/
(function (root) {
'use strict';
const ORIGINS = [
  { id: 'packer', kind: 'hero', name: 'Packer', role: 'The one who makes them fit', parts: [
    [0, 'The small hands', 'You packed the lunches from the age of six, because Mama’s eyes were tired and you could get five sandwiches into a tin made for three. Everyone laughed and said it was a gift. They asked you to pack their carts, their cupboards, their boats. You had never been so proud of anything.'],
    [4, 'What Gorran taught', 'Gorran the butcher put a cleaver in your hand at twelve and said to find the place between the bones, so it is quick, so it does not have to be done twice. He meant pigs. On the night of the first bell he came to your door and could not look at you, and you understood that he had told them who was good at it.'],
    [18, 'A family trade', 'Under the ice of Mournfrost the dead are packed exactly the way you pack: corners first, the long ones along the back, lovers turned to face each other. Nobody taught you that last part. You had always believed you invented it.'],
    [30, 'Whose hands', 'Mama never let you meet her father. She said he was dead, and she said it every time as if she were wishing. You have his thumbs. You have his way of standing. When the Bellwether first saw you lift someone, he began to cry.'],
    ['end', 'What is left', 'There is a mark on your palm the shape of a cleaver’s handle, and it will not wash off. Children cross the road. And every one of them who is alive to cross it is alive because of what that hand did.'],
  ] },
  { id: 'pip', kind: 'hero', name: 'Pip', role: 'Exactly one square', parts: [
    [0, 'The smallest', 'Pip was born one square big and never grew. The doctor said some children are like that. Mama measured her against the doorframe every birthday, and later every night, and each time it was the same she went out and stood in the yard for a while.'],
    [7, 'The counting', 'She could only count to ten when the bell first rang. She learned the rest from watching you work. She has a name for every number now. Forty-one is Aunt Plum. She will not say twelve out loud.'],
    [22, 'The slip', 'She found it in the lining of Mama’s comb case, folded eight times: a slip from the hat, in Grist’s square handwriting. It says PIP. She has known since the boat. She never told you, because you would have looked at her differently while you worked.'],
    [33, 'One square', 'She has practised lying still in a square chalked on the floor. She can do it for an hour. She practises while you sleep, so that you will not have to teach her.'],
  ] },
  { id: 'mama', kind: 'hero', name: 'Mama', role: 'Who took her name out of the hat', parts: [
    [0, 'Linnet', 'Her name was Linnet before it was Mama. She came to Butterwick alone at fifteen, in a rowing boat, with blistered hands and no luggage, and told everyone she was an orphan. She married the first man who never asked her a question.'],
    [12, 'The swap', 'The night before the twelfth meal she went to Alderman Grist’s house and watched him through the window, writing. He wrote one name forty times. She waited until he slept. She took out forty slips that said PIP, and she put in a single one that said LINNET.'],
    [22, 'Her price', 'Grist caught her at the door. He said it would have to be her, then, and it would have to be willingly, with a smile, or he would put the child’s name straight back. That is why she waved. That is why it looked like a train.'],
    [31, 'What she ran from', 'At fifteen she saw her father carry a sack down to the shore and ring a bell over it. The sack was humming. She rowed for two days. She spent the rest of her life making sure none of her children ever learned to pack, and then you turned six, and picked up a lunch tin.'],
  ] },
  { id: 'papa', kind: 'hero', name: 'Papa', role: 'Who went north for help', parts: [
    [0, 'The man who never asked', 'He mended nets and sang flat. He knew his wife had a secret the size of an island and he built her a house round it. He used to say that a family is only people who have agreed to carry the heavy end.'],
    [19, 'The help', 'There was help in the north. He found it in nine days: a lifeboat crew, thirty strong, with harpoons. Grist’s letter reached them first. It said a madman was coming, and that he had eaten his own children. They took his boots and left him on the ice.'],
    [24, 'Practice', 'He did not scream because he had practised. Halla heard him in the cellar, every night, his arm between his teeth, biting down a little harder each time and counting, so that when it was real his children would hear nothing at all.'],
  ] },
  { id: 'bo', kind: 'hero', name: 'Bo', role: 'The boy with the lantern', parts: [
    [0, 'The middle one', 'Not the clever one and not the little one. Bo could whistle through his nose and ride a bicycle backwards and that was all, he said, that was his whole list. He taught Pip both. She only managed the first.'],
    [31, 'Eighty days', 'He followed the Maw with a lantern meaning to stab it, and it breathed in. He has been inside for eighty days. He lost the eye on the third. He kept the lantern lit with what runs down the walls, because he had told Pip once that nothing bad can find you if there is a light on.'],
    [35, 'The seat', 'He asked you to take the arm first because it is the one she likes to hold, and he did not want it to burn. He wanted there to be a part of him she could still hold. He thought about that for a week. He is fifteen.'],
  ] },
  { id: 'wisp', kind: 'hero', name: 'Wisp', role: 'The Alderman’s daughter', parts: [
    [17, 'The girl upstairs', 'Nobody on Butterwick had seen Wisp Grist for two years. She was delicate, her father said. She was locked in, and from her window she could see the hat, and his hand, and the pen. She wrote down every name he cheated. There was no one to give it to.'],
    [20, 'The list behind the list', 'She climbed out on the night your boat left and hid among the oilskins. It was Wisp who put the copy in your coat: every draw, every forgery, and at the bottom, in a child’s round writing, I am sorry I am his.'],
    [22, 'Her father’s girl', 'When he came for the list she stood in front of you. He had spent a hundred lives so that she would never be put in that mouth. He did not see who it was until he had finished pushing.'],
  ] },
  { id: 'grist', kind: 'villain', name: 'Alderman Grist', role: 'The man with the hat', parts: [
    [17, 'A fair system', 'It was Grist who said there must be a lottery, so that no one need feel responsible, and everyone was so grateful that they cried. He bought the hat himself. He offered to keep it at his house, where it would be safe from tampering.'],
    [20, 'Arithmetic', 'He is not a monster. He will tell you so, and show his sums. One daughter. Forty-odd neighbours. He only ever moved a name when it was necessary, and then when it was convenient, and then when someone had been rude to him in the street.'],
    [22, 'What he kept', 'He has a drawer of the slips he removed, every one his own daughter’s name. There are one hundred and six. He used to take them out at night and hold them, and feel like a good father.'],
    [24, 'Afterwards', 'He still wears the hat. There is one slip in the band he cannot bring himself to read. If you fed him to it he would ask, while you lifted him, whether it had been a fair draw.'],
  ] },
  { id: 'bell', kind: 'villain', name: 'The Bellwether', role: 'The first Packer', parts: [
    [30, 'The one who rings it', 'A bell does not ring by itself. Somebody stands under it at dawn with both hands on the rope. For sixty years it has been the same old man in the same wet hood, and he has never once been late.'],
    [31, 'Hesper', 'His name was Hesper and he was the best packer who ever lived. In the famine he was paid to fit a village into one boat. It fitted, all but one square. He had his little sister by the hand. He told her he would come straight back.'],
    [33, 'Sixty years', 'He did come back. She had been so hungry for so long by then that she was mostly mouth. She did not know him, and then she did, and asked if he had brought her anything. He went and found her someone. He has been finding her someone ever since.'],
    [34, 'Grandfather', 'He had a daughter, Linnet, who ran away at fifteen. He followed the bell from island to island for thirty years hoping to see her face. He saw it at four minutes past nine on Butterwick, between the teeth. He had rung for that meal himself.'],
  ] },
  { id: 'lull', kind: 'villain', name: 'The Maw', role: 'Who was called Lull', parts: [
    [12, 'A thing with teeth', 'It has no reason and no mercy. It rises when the bell rings and it wants every square filled. That is what the village says, and it is a great comfort to the village to say it.'],
    [24, 'It hums', 'When it sleeps with its mouth open you can hear it from the tongue: four notes, going down, and then the same four again. Pip knows how the rest goes. It is the lullaby Mama sang. Mama learned it from her father.'],
    [34, 'The last square of all', 'She was seven and exactly one square. She waited in the gap he left her, as she was told. She ate the rope, and the bell-leather, and her shoes, and then a gull, and it was after the gull that she began to grow. Inside all of it, at the very middle, there is a space the size of a little girl. It was never hunger. She has been trying to fill the place where he let go.'],
  ] },
];

const KEPT = [
/* ---------- Butterwick ---------- */
['Grump lost his first scarf on their wedding day and she has knitted him one every winter since. This was the sixty-first. When their names went down she stopped at the row she was on and did not cast off, because casting off is how you say a thing is finished.',
 'He unpicked a little each night while she slept, so that she would never reach the end.'],
['Dough’s mother died having him, so Crumb took him to the bakery in a bread basket and he grew up dusted white. He had been given one job in all his life, stirring, and this spoon to do it with. He brought it down the hill in case his dad needed help.',
 'Crumb had paid Grist ten loaves a week to keep the boy’s name out. It was never in.'],
['Bram saved four years of ferry pennies for it and had it engraved by a man who charged by the letter. He could only afford five words. She said they were the right five. She took it off so the cleaver would not be blunted on it, and handed it to you without a word.',
 'Inside, under the words, in scratches made with a nail that morning: I am home.'],
['Button was held back three years and Miss Fig was held back with him, because she would not move up and leave him to someone impatient. She had drawn that star on the last page the first week she met him, and she had waited three years to show it to him.',
 'The first whole sentence Button ever read alone was the list. She had taught him well enough to read it.'],
['Mags delivered three hundred and twelve chums and cut a button from the first shirt of each, and sewed them inside her coat. When the coat was emptied there were three hundred and eleven. She had been holding this one in her fist.',
 'She whispered to each baby the same thing as it arrived: nobody is ever going to hurt you.'],
['Their mother sewed the bear with two heads’ worth of stuffing so that neither would have to share. They shared it anyway. At night they passed it over the join in their belly, back and forth, until one of them stopped passing, and that was how each knew the other was asleep.',
 'The drawn name was Pia. Mia had practised Pia’s signature for a week.'],
['Hollis grew the flowers from seed because shop ones cost too much, and talked to them every evening about Juniper until the neighbours complained. They opened on the Saturday. She carried them down to the mouth with the roots still on.',
 'They took root by the jaw. They are the only thing that has ever grown there.'],
['Dov could not afford a lamp, so he cut a star from a feed bill and told Sonny it glowed if you shut your eyes hard enough. Sonny said that it did. For four years, every night, each of them pretended for the other.',
 'On the back, under the price of oats, Dov had written: if anyone finds him, he likes to be carried.'],
['Wren wrote forty-four and posted every one to a house with the curtains drawn. Alder read each the hour it came and drafted an answer, and burned it for not being good enough. The forty-fifth was found in Alder’s pocket. It is not very good. It is two words.',
 'Wren saw the smoke from that chimney every evening and always thought it meant supper.'],
['Moss found Biscuit in a sack below the tideline with four that had not lived, and warmed him inside his shirt for two days. He tied the bell on so he would always know where the dog was. It rang behind him all the way down the hill, and he did not turn round, and it did not stop.',
 'It was the good knot. Biscuit chewed through the rope and two of his own teeth.'],
['Plum and Oggy never had children, so they had you three, every Sunday, with this flask and egg sandwiches cut small. She filled it that morning exactly as always. She had counted out five cups before she remembered how many of you were left.',
 'She cheated at cards her whole life. Every time, she cheated so that Pip would win.'],
['It was the one thing she brought in the rowing boat at fifteen. She drew it through your hair and Bo’s and Pip’s every night, a hundred strokes, and she never said who had given it to her. There is a letter scratched on the spine and half filed away. It is an H.',
 'She had a slip of paper in her fist when the mouth closed. She had made certain it was her own name.'],
/* ---------- Mournfrost ---------- */
['Kettle came to mend the stove thirty winters ago and the weather closed in, and when it cleared neither mentioned it. The dent is from the first night a ship was lost on their rocks, when Sleet threw it at the wall. Kettle picked it up and made tea.',
 'They lit the lamp knowing it would show the Maw the island. It showed your boat the island as well.'],
['Marn carved it with the hand that was left, holding the bone in her teeth, so that Nib would stop staring at the gap. She said the seal had one just like it. Nib wore it pinned where everyone could see, and told the whole island about the seal, loudly, so her mother would hear her believing it.',
 'Nib had seen the finger in the snow. She buried it, and she never said.'],
['Their father took it the day before the ice broke. Tarn is grinning at the hill. Fen, at ten, is already watching his brother’s back with one hand half out. Fen has said that if he could climb into any picture and stay he would choose that hand, one second before it was needed.',
 'Tarn let go first, under the ice, to save him. Fen reached in and took hold of what there was.'],
['There was one key to the powder store and Cinder’s father wore it until it was taken off what was left of him, and then Cinder wore it. Dot asked for a turn every day for six years. Cinder said tomorrow. Cinder said tomorrow on the morning of the drinking, and smiled, and swallowed.',
 'Dot had measured out two doses. One of them was for walking in beside.'],
['Thirty singers had a line each on this page. When one was taken the rest learned that part and wrote the name above it. Aria now sings sixteen people and Bassett fourteen. They have not had breath to talk to one another since autumn.',
 'The empty bar is for you. They wanted the Packer to have something to sing.'],
['It is for dragging blocks from the sea. Oke used it to pull up the first face from under the ice, and it was his mother-in-law’s, and he lowered her back very gently and went home and said the fishing was poor. Then he scratched the warning, in case he was not brave enough to say it.',
 'A second line has been scraped out with care. It said: the Packer’s name was Hesper.'],
['Gus had it from birth and it had shrunk, he said, though it was he who had grown. He put it over a starving stranger in a cellar because that is what is done with a blanket. He asked afterwards if he might have it back at some point. Then he heard the bell, and said it didn’t matter.',
 'Papa tore it in two that night. Your half has been round Pip since the Gullet.'],
['Mister was a sock of Pell’s mother’s. Umma put the eyes on the week of the funeral so that there would be something in the house that looked at the child the way her mother had. She never once told Pell whose sock it was. Pell always knew whose sock it was.',
 'Umma reached the last verse and began again from the first. She did it nine times.'],
['It belonged to Ivo’s wife, who went under the ice in November with Liss’s husband holding her wrist. Two were left on the shore. One of them began calling the other by the wrong name, and the other one looked at his face, and answered.',
 'His wife was called Ann. In all that winter he only slipped twice and called her Liss.'],
['There were forty doses when the island was sealed. Sall wrote a name on the label for each and crossed it out after. Thirty-nine are crossed. The fortieth says Sall, and that is crossed as well, in a hurry, and Perrin is written over the top.',
 'Perrin felt the needle and knew whose it was. He thanked her as if he didn’t.'],
['It is twenty-six miles round the coast and Brisk shouted at every door. The children went up into the caves, all twenty-six of them, one for each mile. Brisk stood at the cave mouth and could have stayed. There was room. Brisk counted it, the way you would, and there was room for exactly one.',
 'Lally had heard the shouting pass the house and had been so happy that Brisk would live.'],
['A neighbour took it on the last good Sunday. Papa carried it north inside his shirt and showed it to the men who took his boots, to prove his children were uneaten. One looked at it a long while before he said it proved nothing. It has his fingerprints on each face, one over another over another.',
 'He has written on the back, for whoever packs him: it’s all right, it was always going to be all right, I had this.'],
/* ---------- The Gullet ---------- */
['Noor had hair to her waist and Kit had admired it from two pews back for a decade. Down here it came away in a day. Kit went on combing the bare, wet place every morning at the same hour, very lightly, saying which plait it would be, and Noor sat still for it.',
 'The teeth of the comb are in Kit’s own arm. It was that, or let the acid reach her.'],
['Agg was paid to foster one. She took nine because they were standing together. When they were swallowed she worked out what nine children need and what one mother weighs, and she started at the calf. She saved each one’s teeth so that they would be able to find them in heaven and chew.',
 'The ninth bag is empty and labelled. She never meant to live to fill it.'],
['Gorran sharpened on it for forty years and hummed while he did. It was he who told the village that you could do this work, and he has asked Mell every day since to take one more piece off him. Mell thinks it is for food. Gorran is paying.',
 'He left the stone to you. There is no note. There was no part of him left that could write.'],
['They had been courting five weeks when the acid took her legs and the top of him. What was left was laid side by side to die and it healed instead, into one. They agreed on the rib by a vote. It was two to none, and it was the first thing they ever decided as a married couple.',
 'Ember can feel it when Ash is lying. Ash has said “it doesn’t hurt” four hundred times.'],
['Scribe was Grist’s clerk and copied every draw without asking why one name came up so often and one never did. Swallowed, Scribe began to write them properly. There is nothing to write with in a stomach, so Scribe opened a vein, and Quill held the light, and later Quill held the vein.',
 'The first name on the first page is sixty years old. It says Lull, aged seven, one square.'],
['Hana bought them a size too big so they would last. Lolo’s feet were in them when they were taken. Hana went back along the tongue on her hands to find them, emptied them out, washed them, and has told Lolo every morning that she is saving them for best.',
 'Lolo woke on the second day and saw. She has been pretending to dream ever since, for Hana.'],
['Lark had one bandage and Bo had one hole in his face. She folded it into a flower first so that he would laugh, and he did, and that is when she decided. She gave the blood a cup at a time and told him it was Wick’s, because Bo would never have taken it from her.',
 'Wick went without, too. Some of what is keeping your brother warm is his.'],
['Pearl was a dressmaker and did wedding hems. She has sewn ninety-one people shut over powder by touch, and she has threaded the needle afterwards each time with her tongue so that the next would not have to wait and think. She knows Soot by a scar she put there herself, on purpose, in the shape of a P.',
 'She was not blinded by the acid. She asked Soot to do it, after the fortieth.'],
['The first time through it took the legs. The second time the face. Each time Tamsin came back along the tongue toward the sound of Rue calling, until Rue understood that the calling was what made her crawl, and stopped, and lay in silence all night with both hands over their mouth. She came anyway.',
 'She could not speak without it, so she tapped on Rue’s hand. It was always the same three taps.'],
['Corin tore the last page from the ship’s log and folded three boats to keep them quiet while the water came in. It reached the youngest first. He kept folding. Maud, who had come aboard with two of her own, took the paper out of his hands a long time afterwards and finished the sail.',
 'The page is the passenger list. Unfolded, you can read all five children, and that they travelled free.'],
['It came off a scrapped bicycle and he spent a summer getting the rust out. He was running behind her with his hand on the seat, saying I’ve got you, I’ve got you, and he had meant to let go at the corner. The first bell rang when they were three yards from the corner.',
 'He rang it once in the dark, every night for eighty days, in case she was listening.'],
['Hush was found in a fishing net as a baby and has never made a sound, and Moth has spoken for them since they were both four. When the pencil went round, those without hands held it in their mouths. Those without mouths were helped. It took three days, and it is one word.',
 'It is not all one hand after all. The L is your mother’s.'],
];

const VILLAINS = {
  grist: { name: 'Grist', role: 'Alderman Grist', title: 'Feed him instead', col: '#a58a62', hat: 'alderman', pitch: .62, spares: 'Grist is in the crowd.',
    rule: 'Pack Grist and one glowing neighbour of the same size can stay out of the mouth, and live. He will not be cut.',
    grab: ['There has been a clerical error.', 'I have a daughter. Had. I had a daughter.', 'I can have your name taken out. Both your names.', 'You would not dare. I AM the list.'],
    cut: 'That is not how it is done. There are forms.',
    inside: ['It was a fair system!', 'I only ever held the hat.', 'Take the little one. Look, she hardly takes up any room.'],
    last: 'Was it a fair draw? Just tell me it was a fair… ',
    end: 'It ate the Alderman slowly, from the hat down.' },
  bell: { name: 'Bellwether', role: 'the Bellwether', title: 'The hand on the rope', col: '#8b857e', hat: 'cowl', pitch: .45, spares: 'The Bellwether has come to watch.',
    rule: 'Pack the Bellwether and one glowing neighbour can walk free. He will not be cut, and he will not lie beside either of the two in the last wish.',
    grab: ['Corners first, child. I would have started with the corners.', 'You hold them exactly as I did.', 'She gets hungry. You don’t know what she is like when she’s hungry.', 'Linnet had your face. Don’t. Don’t look at me with it.'],
    cut: 'I have been cut before, grandchild. It does not take.',
    inside: ['Don’t put me near those two. I can’t watch people love each other.', 'Lull? It’s me. I came back.', 'Sixty years I have wondered what it is like in here.'],
    last: 'I am here, Lull. Your brother is here. Chew.',
    end: 'It would not swallow him. It only kept chewing.' },
};
const WALKED = ['I can go? I can… go?', 'I’ll tell everyone what you did. The good part.', 'I won’t look back. I’m sorry. I can’t look back.', 'I’ll remember their names for you, Packer.'];

const Lore = { ORIGINS, KEPT, VILLAINS, WALKED };
if (typeof module !== 'undefined' && module.exports) module.exports = Lore; else root.Lore = Lore;
})(this);
