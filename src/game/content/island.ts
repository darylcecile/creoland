import type { Discovery, District, Item, NPC } from '../types'

export const districts: District[] = [
  { id: 'cove', name: 'Coconut Cove', kind: 'village', biome: 'coast', minXp: 0, neighbours: ['cane'],
    description: 'Lina runs a radio station from a boat shed. At high tide, waves get into every interview.' },
  { id: 'cane', name: 'Cane Crossroads', kind: 'village', biome: 'farm', minXp: 100, neighbours: ['cove', 'creek'],
    description: 'Follow the smell of Dev’s hot griddle through the cane fields to the lunch stalls.' },
  { id: 'creek', name: 'Mangrove Creek', kind: 'village', biome: 'river', minXp: 220, neighbours: ['cane', 'ridge'],
    description: 'Fish baskets travel downriver. Herons watch the morning auction from the mangroves.' },
  { id: 'ridge', name: 'Ebony Ridge', kind: 'village', biome: 'forest', minXp: 360, neighbours: ['creek', 'heights'],
    description: 'Bicycle bells echo under the ebony trees. The forest path ends at a lookout.' },
  { id: 'heights', name: 'Tea Heights', kind: 'village', biome: 'hills', minXp: 520, neighbours: ['ridge', 'junction'],
    description: 'Mist rolls over rows of tea. The growers keep a kettle and a dry seat for visitors.' },
  { id: 'junction', name: 'Market Junction', kind: 'town', biome: 'market', minXp: 700, neighbours: ['heights', 'harbour'],
    description: 'Bus conductors call out destinations over the clink of alouda glasses.' },
  { id: 'harbour', name: 'Harbour City', kind: 'city', biome: 'harbour', minXp: 900, neighbours: ['junction'],
    description: 'A converted warehouse holds a studio, a dance floor and a window onto the docks.' },
]

function person(districtId: string, name: string, sprite: number, greeting: string, role: NPC['role'] = 'resident'): NPC {
  return { id: name.toLowerCase(), districtId, name, sprite, greeting, role }
}

export const npcs = [
  person('cove', 'Lina', 5, 'Alo, alo! Hear that hiss? My studio has a sea breeze.'),
  person('cove', 'Mira', 15, 'Enn koko? A coconut? I tap each one before I open it.'),
  person('cove', 'Jo', 20, 'Mo apel Jo. I’m Jo. That little blue boat is mine.'),
  person('cove', 'Tara', 9, 'Delo fre! Cold water! I keep the glasses in the shade under the counter.', 'merchant'),

  person('cane', 'Dev', 10, 'Ou finn manze? Have you eaten? I always make one extra dholl puri.'),
  person('cane', 'Pia', 23, 'Banann bien mir! Very ripe bananas! The speckled ones go first.', 'merchant'),
  person('cane', 'Sam', 2, 'Mo koup kann. I cut cane. Find me by the lunch queue at noon.'),
  person('cane', 'Nita', 13, 'Ekout sa! Listen to this! Even a spoon on a pan has a tune.'),

  person('creek', 'Sara', 1, 'Pwason fre! Fresh fish! My voice carries all the way to the bridge.', 'merchant'),
  person('creek', 'Yann', 12, 'Dousman! Slowly! I count birds here before the boats come in.'),
  person('creek', 'Salma', 3, 'Mo tres panie. I weave baskets. Feel how tight that rim is.'),
  person('creek', 'Dan', 26, 'Kot mo bizin ale? Where do I need to go? The ink ran on my delivery slip.'),

  person('ridge', 'Ravi', 6, 'Ou bizin enn bisiklet? Need a bike? My bikes are free to borrow or Rs 120 to buy.', 'bike'),
  person('ridge', 'Elsa', 11, 'Fer silans. Keep quiet. I record the forest between gusts of wind.'),
  person('ridge', 'Luc', 0, 'Mo vann fri. I sell fruit. Guavas travel well in a saddlebag.', 'merchant'),
  person('ridge', 'Kavi', 24, 'Get lao! Look up! I tag the trees along this trail.'),

  person('heights', 'Asha', 25, 'Enn tas dite? A cup of tea? I picked these leaves myself.'),
  person('heights', 'Bo', 16, 'Mo get lesiel. I watch the sky. My rain gauge is an old jam jar.'),
  person('heights', 'Rina', 19, 'Bienveni! Welcome! I look after the hall bookings and organise the village concerts.'),
  person('heights', 'Aziz', 14, 'Dite so! Hot tea! I write each grower’s name on the bag.', 'merchant'),

  person('junction', 'Noor', 7, 'Prepar zot tiket! Get your tickets ready! I can hear my bus before I see it.'),
  person('junction', 'Ali', 18, 'Alouda bien fre! Ice-cold alouda! Watch those little seeds float.', 'merchant'),
  person('junction', 'May', 17, 'Mo pe atann bis. I’m waiting for the bus. My sister’s meeting me at the other end.'),
  person('junction', 'Jay', 22, 'Mo koz lor radio. I speak on the radio. I read out the bus times from this booth.'),

  person('harbour', 'Leela', 27, 'Ou pare? Are you ready? I raise one finger just before we go live.'),
  person('harbour', 'Tiom', 8, 'Ou anvi danse? Would you like to dance? My group plays sega on the quay every afternoon.'),
  person('harbour', 'Rose', 21, 'Vinn gete! Come and see! I grind the cinnamon for my cakes right here at the stall.', 'merchant'),
  person('harbour', 'Ana', 4, 'Mo okip lasal. I look after the hall. I edit recordings in the sound booth at the back.'),

  person('cove', 'Kiran', 28, 'Mo pe al lapes. I’m going fishing. That heron knows my boat by the sound of the oars.'),
  person('cove', 'Claude', 29, 'Ki kouler ou kontan? What colour do you like? I mixed three shades of green for the water in my painting of the lagoon.'),
  person('cove', 'Fiza', 30, 'Ou anvi enn gato pima? Fancy a chilli fritter? I bring a whole tray down to the beach at noon.'),
  person('cove', 'Yuki', 31, 'Delo-la bien kler. The water is very clear. On my last dive I saw an octopus change colour.'),
  person('cove', 'Sasha', 32, 'Nou zwe sega. We play sega. Hear those seeds rattling in my maravann?'),
  person('cove', 'Mika', 33, 'Sey sa sapo-la. Try this hat on. I wove the brim wide enough to shade your ears.'),
  person('cove', 'Vina', 34, 'Asiz isi. Sit here. I’ve watched my grandchildren learn to swim from this bench.'),
  person('cove', 'Lou', 35, 'Bonzour! Good morning! I’ve been visiting my neighbours on this street for fifty years.'),
  person('cove', 'Zayn', 36, 'Mo ser sa. That’s my sister. We wear matching red caps so Mum can spot us on the beach.'),
  person('cove', 'Ari', 37, 'Mo sorti Rodrig. I’m from Rodrigues. I brought my cousins a jar of lime pickle.'),
  person('cove', 'Mei', 38, 'Lekol finn fini! School’s out! I’ve got a kite folded up in my schoolbag.'),
  person('cove', 'Pat', 39, 'Nou al marse? Shall we go for a walk? I still do a lap of the bay before breakfast at seventy.'),

  person('cane', 'Raj', 40, 'Nou koumans travay boner. We start work early. I cut the first row of cane by moonlight.'),
  person('cane', 'Nisha', 41, 'Ou anvi roti avek kari? Would you like roti with curry? My pumpkin curry takes all morning.'),
  person('cane', 'Kim', 42, 'Komie mang ou bizin? How many mangoes do you need? I save the tiny ones for my pickle stall.'),
  person('cane', 'Ash', 43, 'Pas mwa lakle-la, silvouple. Pass me the key, please. Let’s see if this tractor will start now.'),
  person('cane', 'Irfan', 44, 'Ou finn gout sa dimiel-la? Have you tasted this honey? My bees spent November in the lychee trees.'),
  person('cane', 'Devi', 45, 'Mo aroz bann plant aswar. I water the plants in the evening. The mint has taken over my garden again.'),
  person('cane', 'Robert', 46, 'Mo ti travay dan moulin. I used to work at the mill. I still wake up in time for the first shift.'),
  person('cane', 'Tao', 47, 'Ki ler rekreasion? What time is break? I promised my best friend half my pineapple.'),
  person('cane', 'Iman', 48, 'Mo pe rod mo kouzin. I’m looking for my cousin. We’re taking our first bus trip together today.'),
  person('cane', 'Jules', 49, 'Sa larout-la al kot laplaz? Does this road lead to the beach? I’m following the little blue bike in my picture book.'),
  person('cane', 'Pari', 50, 'Pran enn pou ou mama. Take one for your mum. I made these coconut sweets with my granddaughter.'),
  person('cane', 'Nico', 51, 'Vinn zwe boul avek nou! Come play football with us! My school shoes are the goalposts.'),

  person('creek', 'Anil', 52, 'Mont dan bato enn par enn. Get into the boat one at a time. I’ll take you through my favourite bend in the river.'),
  person('creek', 'Chris', 53, 'Ou finn trouv mo lamson? Have you seen my fishhook? I lent my glasses to the fish seller.'),
  person('creek', 'Lian', 54, 'Ou trouv eron deryer bann rasinn? Can you see the heron behind the roots? That’s the third one in my sketchbook today.'),
  person('creek', 'Farah', 55, 'Mo met inpe plis lasos? Shall I add a little more sauce? The fish sellers come over with bread to mop up my rougaille.'),
  person('creek', 'Siven', 56, 'Ou prefer enn panie avek de lans? Would you prefer a basket with two handles? I made my first one to carry crabs.'),
  person('creek', 'Alix', 57, 'Pa kas bann fey-la. Don’t pick the leaves. I’m measuring how fast each mangrove seedling grows.'),
  person('creek', 'Sita', 58, 'Lontan nou ti naz isi. We used to swim here long ago. My little brother always beat me to the bridge.'),
  person('creek', 'Remy', 59, 'Ou kapav ed mwa konte? Can you help me count? My class is doing a survey and the crabs keep moving.'),
  person('creek', 'Nael', 60, 'Mo frer pe atann lot kote. My brother is waiting on the other side. You’ll recognise him by the purple umbrella.'),
  person('creek', 'Jade', 61, 'Kot mo kapav ranpli mo boutey? Where can I fill my bottle? I’ve walked all the way from the cane fields.'),
  person('creek', 'Moza', 62, 'Zordi mo bann ti-zanfan pe vinn get mwa. My grandchildren are coming to see me today. I’ve hidden paper boats in my apron.'),
  person('creek', 'Kai', 63, 'Nou fer enn lekours ziska pon? Shall we race to the bridge? I’ve been practising all week in my new trainers.'),

  person('ridge', 'Dani', 64, 'Kan sime-la separ an de, tourn a gos. When the path forks, turn left. I lead the sunrise walk every Sunday.'),
  person('ridge', 'Ashwin', 65, 'Ou finn gonfle toulede larou? Did you pump up both tyres? I keep a little pump under my workbench.'),
  person('ridge', 'Camille', 66, 'Mo kapav tir enn foto ou avek ou bisiklet? May I take a photo of you with your bike? I’m making a calendar of local riders.'),
  person('ridge', 'Shan', 67, 'Res lor sime pou pa kraz bann ti plant. Stay on the path so you don’t crush the seedlings. I planted these ebonies with Kavi.'),
  person('ridge', 'Elia', 68, 'Komie letan pou ariv lao? How long will it take to reach the top? I promised my dad a picnic above the clouds.'),
  person('ridge', 'Marcel', 69, 'Tini sa bout dibwa-la pou mwa. Hold this piece of wood for me. I’m building a low bench for the nursery children.'),
  person('ridge', 'Kamla', 70, 'Kan mo ti tipti, pa ti ena sa pon-la. When I was little, this bridge wasn’t here. We crossed on a fallen tree.'),
  person('ridge', 'Joey', 71, 'Ou kone kouma sa zwazo-la apele? Do you know what this bird is called? I need one more name for my school project.'),
  person('ridge', 'Amin', 72, 'Mo finn amenn enn palto pou mo papa. I brought a jacket for my dad. He always says he’s warm until we reach the top.'),
  person('ridge', 'Morgan', 73, 'Ena enn sime pli kourt pou retourne? Is there a shorter way back? My walking group is already on the bus.'),
  person('ridge', 'Lin', 74, 'Anou repoze avan nou kontinie. Let’s rest before we carry on. At my age I get to choose the best picnic spots.'),
  person('ridge', 'Zia', 75, 'Ou tann sa tapaz-la dan bwa? Can you hear that noise in the woods? I’m trying to copy it on my flute.'),

  person('heights', 'Radha', 76, 'Kas zis bann zenn fey ki lao. Pick only the young leaves at the top. My aunt taught me to pick tea with either hand.'),
  person('heights', 'Jean', 77, 'Gout dite-la avan ou azout disik. Taste the tea before you add sugar. I can usually tell which hillside it grew on.'),
  person('heights', 'Neel', 78, 'Bann dipin-la fek sorti dan four. The loaves have just come out of the oven. My first customer likes both crusty ends.'),
  person('heights', 'Sana', 79, 'Dapre mo bann not, yer ti fer pli fre. According to my notes, it was cooler yesterday. I’ve kept a weather diary since I was nine.'),
  person('heights', 'Florence', 80, 'Ou anvi mo atas bann fler-la avek enn riban? Would you like me to tie the flowers with a ribbon? I save the gold ones for weddings.'),
  person('heights', 'Avi', 81, 'Ekout bien avan ou repet apre mwa. Listen carefully before you repeat after me. My youngest pupil sings louder than the whole choir.'),
  person('heights', 'Sunita', 82, 'Depi mo finn pran retret, mo pe aprann zwe piano. Since I retired, I’ve been learning the piano. My grandson turns the pages for me.'),
  person('heights', 'Noa', 83, 'Si lapli arete, nou pou zwe deor. If the rain stops, we’ll play outside. I’ve drawn a hopscotch grid under the school veranda.'),
  person('heights', 'Riaz', 84, 'Mo pe gard enn plas pou mo tantinn. I’m saving a seat for my aunt. She knows every verse of tonight’s opening song.'),
  person('heights', 'Emi', 85, 'Ou kapav dir mwa kot dernie bis arete? Can you tell me where the last bus stops? My map fell apart in the rain.'),
  person('heights', 'Gael', 86, 'Mem kan ena brouyar, mo trouv mo lakaz depi isi. Even in the mist, I can see my house from here. I painted the roof bright orange when I turned sixty.'),
  person('heights', 'Yasmin', 87, 'Mo finn koud sa zip-la momem. I sewed this skirt myself. The pockets are just big enough for my concert tickets.'),

  person('junction', 'Reshma', 88, 'Komie met latwal ou bizin pou fer sa rob-la? How many metres of fabric do you need to make that dress? I still have a roll of the blue print my sister wore for Eid.'),
  person('junction', 'Dominique', 89, 'Atann bis-la aret net avan ou desann. Wait for the bus to stop completely before you get off. I drive this route twice before breakfast.'),
  person('junction', 'Wen', 90, 'Si ou pena lamone, ou kapav pey par kart. If you don’t have cash, you can pay by card. My parents started this shop with a tin of coins.'),
  person('junction', 'Jess', 91, 'Ou anvi mo koup zis bout ou seve? Would you like me to trim just the ends of your hair? I cut my own fringe in the shop window as a kid.'),
  person('junction', 'Iqbal', 92, 'Ou finn ekrir ladres deryer lanvlop-la? Did you write the address on the back of the envelope? I collect stamps from every island our post office serves.'),
  person('junction', 'Vijay', 93, 'Sey toulede dhol avan ou deside lekel pou aste. Try both dhol drums before you decide which one to buy. I sold my first dhol to my own wedding band.'),
  person('junction', 'Mado', 94, 'Kan mo ti ouver mo premie latab, bazar ti pli tipti. When I opened my first stall, the market was smaller. My granddaughter now sells flowers where I sold onions.'),
  person('junction', 'Yanick', 95, 'Eski mo kapav gagn enn rediksion avek mo kart etidian? Can I get a discount with my student card? I’m saving for a second-hand guitar.'),
  person('junction', 'Rehana', 96, 'Si ou trouv mo garson, dir li mo kot lorloz-la. If you see my son, tell him I’m by the clock. He went to find us two glasses of alouda.'),
  person('junction', 'Robin', 97, 'Ki bis mo bizin pran pou al Porlwi san sanz bis? Which bus goes to Port Louis without a change? I’ve got a suitcase full of glass jars.'),
  person('junction', 'Leong', 98, 'Mo rapel lepok kot enn roupi ti ase pou dezene. I remember when one rupee was enough for lunch. I still queue at the same noodle stall.'),
  person('junction', 'Anya', 99, 'Ou kapav vey mo sak pandan mo esey sa soulie-la? Can you watch my bag while I try on these shoes? I need a pair that can survive a whole night of dancing.'),

  person('harbour', 'Alex', 100, 'Avan nou pas prosin sante, pou kisann-la ou anvi fer enn dedikas? Before we play the next song, who would you like to dedicate it to? My mum calls in under a different name every Friday.'),
  person('harbour', 'Dinesh', 101, 'Nou bizin fini sarye tou sa bann kes-la avan bato ale. We need to finish moving all these crates before the ship leaves. I can tell which ones hold pineapples by the smell.'),
  person('harbour', 'Anwar', 102, 'Si ou pa manz pima, mo kapav prepar enn lasos apar. If you don’t eat chilli, I can prepare a separate sauce. My brothers still argue over how hot our octopus curry should be.'),
  person('harbour', 'Charlie', 103, 'Eski ou dakor pou mo anrezistre seki ou pe dir mwa? May I record what you’re telling me? My first interview was with the woman who rings the harbour bell.'),
  person('harbour', 'Pascal', 104, 'Sa finn pran mwa trwa mwa pou fer sa ti bato-la. It took me three months to make this model boat. I cut the sails from my grandfather’s old shirt.'),
  person('harbour', 'Maya', 105, 'Kan soley kouse, kouler lamer sanze telman vit ki mo bizin degaze. At sunset the sea changes colour so fast that I have to hurry. I mix six blues before I start painting.'),
  person('harbour', 'Odette', 106, 'Sa batiman kot zot zwe lamizik la ti enn depo lontan. The building where they play music used to be a warehouse. I kept the keys for thirty years.'),
  person('harbour', 'Krish', 107, 'Mo profeser finn demann nou pou rakont enn zistwar lor lepor. My teacher asked us to tell a story about the port. Mine starts with a cat that sailed to Réunion.'),
  person('harbour', 'Alya', 108, 'Depi ki mo ser finn al etidie deor, nou koz toule Dimans. Since my sister went abroad to study, we talk every Sunday. I hold the phone out so she can hear the sega.'),
  person('harbour', 'Max', 109, 'Si bato-la ariv an retar, eski mo pou gagn dernie bis? If the ship arrives late, will I catch the last bus? I promised my cousins I’d be home for Divali.'),
  person('harbour', 'Lila', 110, 'Sa fer sinkant an depi ki nou finn danse ansam pou premie fwa. It’s been fifty years since we first danced together. My partner and I still disagree about who asked whom.'),
  person('harbour', 'Rio', 111, 'Mem si mo gagn per, mo pou sant devan tou dimounn aswar. Even though I get scared, I’ll sing in front of everyone tonight. Look for the silver shoes under the microphone.'),
]

function site(districtId: string, id: string, name: string, description: string, itemId: string): Discovery {
  return { districtId, id, name, description, reward: { xp: 10, coins: 4, itemId } }
}

export const discoveries = [
  site('cove', 'palm', 'Bent palm', 'Mira marks the fallen koko with chalk.', 'coconut'),
  site('cove', 'jetty', 'Blue jetty', 'A little blue bato rocks against the jetty.', 'postcard'),
  site('cove', 'shed', 'Boat shed', 'A radio crackles inside. Brass plate: “Nou lavwa”', 'badge'),
  site('cane', 'prices', 'Price board', 'Enn banann: Rs 3. Pia has written the price in chalk.', 'banana'),
  site('cane', 'mill', 'Cane press', 'The rollers squeeze pale green juice from the kann.', 'juice'),
  site('cane', 'griddle', 'Iron griddle', 'Dev rolls split-pea filling inside each flatbread before cooking it.', 'puri'),
  site('creek', 'bridge', 'Red bridge', 'The path forks just beyond the pon rouz. A sign points to the landing.', 'postcard'),
  site('creek', 'landing', 'Fish landing', 'A bell hangs above the first stall at the bazar.', 'fritters'),
  site('creek', 'walk', 'Boardwalk', 'Yann’s guide shows an eron with long legs and a curved neck.', 'print'),
  site('ridge', 'lookout', 'Ridge lookout', 'A wooden listening horn catches the sound of wind in the leaves.', 'guava'),
  site('ridge', 'nursery', 'Tree nursery', 'Kavi writes the planting date on a tag for each pye dibwa.', 'print'),
  site('ridge', 'rack', 'Cycle rack', 'Each parking space has a painted number. A little wheel marks the end of the row.', 'patch'),
  site('heights', 'gauge', 'Rain gauge', 'Bo’s jam jar has two marks, one for yer and one for zordi.', 'tea'),
  site('heights', 'hall', 'Village hall', 'Rina’s number is at the bottom of the booking sheet for the lasal.', 'lamp'),
  site('heights', 'scales', 'Tea scales', 'Aziz uses different shapes for the dite nwar and dite ver tags.', 'tea'),
  site('junction', 'clock', 'Station clock', 'Wit-er. The morning rush starts as the station clock chimes.', 'ticket'),
  site('junction', 'bay', 'Stop two', 'Deziem bistop. A noticeboard hangs under the shelter.', 'ticket'),
  site('junction', 'ice', 'Ice counter', 'Ali soaks basil seeds for the next jug of alouda.', 'alouda'),
  site('harbour', 'stage', 'Quayside stage', 'A ravann, a maravann and a triangle wait for the sega musicians.', 'programme'),
  site('harbour', 'spices', 'Spice scales', 'Rose keeps the curled sticks of kanel separate from the powder.', 'cake'),
  site('harbour', 'console', 'Studio console', 'Six channels feed one speaker. Console sign: “Ekoute avan”', 'badge'),
]

function food(id: string, name: string, description: string, price: number): Item {
  return { id, name, description, price, kind: 'food' }
}

function souvenir(id: string, name: string, description: string): Item {
  return { id, name, description, kind: 'keepsake' }
}

export const items: Item[] = [
  food('coconut', 'Delo koko', 'Cool coconut water from Mira’s grove.', 5),
  food('banana', 'Banann', 'A ripe banana with a spotted skin.', 3),
  food('juice', 'Zi kann', 'Freshly pressed sugar cane juice.', 6),
  food('puri', 'Dholl puri', 'Split-pea flatbread rolled around curry and chutney.', 12),
  food('fritters', 'Gato pima', 'Crisp split-pea fritters with chilli, also known as gâteaux piments.', 8),
  food('guava', 'Goyav', 'A pink guava with crunchy seeds.', 4),
  food('tea', 'Dite', 'A flask of hot tea from the hills.', 7),
  food('alouda', 'Alouda', 'Cold sweet milk with basil seeds and agar jelly.', 10),
  food('cake', 'Gato patat', 'Sweet potato pastry with a coconut filling.', 9),
  { id: 'notebook', name: 'Lina’s notebook', kind: 'tool', description: 'Seven tabs, one for each district, with room for your own story.' },
  souvenir('postcard', 'Lagoon postcard', 'A little blue boat at the mouth of the river.'),
  souvenir('badge', 'Radio pin', 'A wave becomes a sound wave on the brass pin.'),
  souvenir('recipe', 'Dev’s recipe', 'A fish dish made with the morning catch from Sara’s market.'),
  souvenir('print', 'Bird print', 'Yann’s ink drawing of a heron at low tide.'),
  souvenir('map', 'Market map', 'Yann’s map with a circle around the fish market.'),
  souvenir('patch', 'Wheel patch', 'A little embroidered wheel from Ravi’s workshop.'),
  souvenir('tape', 'Forest tape', 'One perfectly timed bicycle bell and its double echo.'),
  souvenir('lamp', 'Divali card', 'Rina’s invitation to a Festival of Lights concert.'),
  souvenir('label', 'Grower’s label', 'Asha’s signature beside a drawing of a teapot.'),
  souvenir('ticket', 'Bus ticket', 'Noor punched a star beside the stop.'),
  souvenir('programme', 'Sega programme', 'Tiom’s signature is on the programme for the quayside show.'),
  souvenir('record', 'First broadcast', 'A copy of the island show, from your first greeting to your final thanks.'),
]
