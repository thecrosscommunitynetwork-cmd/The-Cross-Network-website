// Week of Sun 6 to Sat 12 Dec 2026: 4 posts a day on Facebook and Instagram, two of them Reels.
// Facts come only from the site's own place and story text (sidequest/map.html, /places, /stories).
// Times are UK time (GMT in December, the same as UTC).
// Every Facebook link carries ?s=<post id> so the site can count which post sent people (see /api/visits).
const SITE = 'https://themagpyemap.co.uk';
// Hashtag test: three sets rotate evenly across Reels and picture posts. Instagram allows 5 hashtags.
const TAGS = {
  A: '#MagpyeMap #Wigan #Wiganer #WiganLife #ThingsToDoInWigan',          // local people
  B: '#MagpyeMap #WiganHistory #LancashireHistory #LocalHistory #HeritageTrail', // history fans
  C: '#MagpyeMap #Wigan #HiddenGems #NorthWestEngland #ExploreLancashire',  // days out
};
const DAYS = [['2026-12-06', 'Sun 6 Dec'], ['2026-12-07', 'Mon 7 Dec'], ['2026-12-08', 'Tue 8 Dec'], ['2026-12-09', 'Wed 9 Dec'],
  ['2026-12-10', 'Thu 10 Dec'], ['2026-12-11', 'Fri 11 Dec'], ['2026-12-12', 'Sat 12 Dec']];
const SLOTS = [['07:45', 'post'], ['12:15', 'reel'], ['17:15', 'post'], ['19:45', 'reel']];

// [art, theme, page, slides, facebook text, instagram text]
// Slide types: hook {kick,h,sub} · fact {big,txt} · list {h,items} · cta {h}
const RAW = [
// ---- Sat 5 ----
['pins', 'brick', '/', [
  { t: 'hook', kick: 'Free to explore', h: 'Wigan has a hidden side.', sub: "We've mapped it." },
  { t: 'list', h: 'Over 70 places', items: ['Pit memorials and canal locks', 'Old mills and Victorian parks', 'Nature reserves and viewpoints', 'Statues, legends and stories'] },
  { t: 'cta' }],
 "Wigan has a hidden side. We've mapped it. 🗺️\n\nOver 70 places across the borough: pit memorials, canal locks, old mills, nature reserves, statues and stories most of us walk straight past. Find them, collect points, and add your own memories of the town.\n\nIt's free, and it works on your phone. Have a look 👇",
 "Wigan has a hidden side. We've mapped it. 🗺️\n\nOver 70 places: pit memorials, canal locks, old mills, nature reserves and the stories behind them. Free on your phone."],
['pier', 'canal', '/places/wigan-pier-basin/', [
  { t: 'hook', kick: '60-second history', h: "There's a pier in Wigan… and no sea.", sub: "Here's why." },
  { t: 'fact', big: 'Coal', txt: 'Wigan "Pier" was a coal tippler. Wagons tipped coal straight into barges on the canal.' },
  { t: 'fact', big: 'A joke', txt: 'Music-hall comedians made fun of the idea of a seaside pier in industrial Wigan.' },
  { t: 'fact', big: '1937', txt: "George Orwell's The Road to Wigan Pier fixed the name in the national memory." },
  { t: 'cta', h: 'Find it on the map.' }],
 "There's a pier in Wigan… and no sea. 🌊❌\n\nWigan \"Pier\" was a coal tippler: wagons from nearby pits tipped coal straight into barges on the Leeds and Liverpool Canal. Music-hall comics joked about Wigan's seaside pier, and Orwell's 1937 book made the name famous. The original was scrapped in 1929, and a replica stands at the basin today.\n\nIt's a quest site worth 150 points on the Magpye Map 👇",
 "There's a pier in Wigan… and no sea. 🌊❌ It was a coal tippler, and the joke stuck. Watch to the end for how Orwell made it famous."],
['woods', 'park', '/places/', [
  { t: 'hook', kick: 'Free days out', h: '5 free places for a winter walk.', sub: 'All in the borough.' },
  { t: 'list', h: 'Pick one', items: ['Haigh Woodland Park', 'Mesnes Park', 'Pennington Flash', 'Three Sisters', 'Wigan Flashes'] },
  { t: 'cta', h: 'Directions for all of them.' }],
 "5 free places for a winter walk 🥾\n\n🌳 Haigh Woodland Park: woods, walks and play around Haigh Hall\n⛲ Mesnes Park: Victorian park from 1878\n🦆 Pennington Flash: a lake with bird hides\n⛰️ Three Sisters: landscaped from old colliery spoil heaps\n🐦 Wigan Flashes: lakes rich in birdlife\n\nWhich one are you going to? Directions for all of them here 👇",
 "5 free places for a winter walk 🥾 Swipe for the list. Which one are you going to? Tell us below."],
['monument', 'ink', '/places/tyldesley-monument/', [
  { t: 'hook', kick: '25 August 1651', h: 'Wigan had a Civil War battle.', sub: 'The Battle of Wigan Lane' },
  { t: 'fact', big: 'Royalists', txt: 'A Royalist force under the Earl of Derby was beaten by Parliament\'s troops on Wigan Lane.' },
  { t: 'fact', big: 'Killed', txt: 'The Royalist commander, Sir Thomas Tyldesley, died in the fighting.' },
  { t: 'fact', big: 'Still there', txt: 'A monument marks the spot where he fell.' },
  { t: 'cta', h: 'Go and find it.' }],
 "Wigan had a Civil War battle. ⚔️\n\nOn 25 August 1651, a Royalist force under the Earl of Derby was beaten by Parliament's troops on Wigan Lane. The Royalist commander, Sir Thomas Tyldesley, was killed, and a monument still marks the spot where he fell.\n\nHave you ever spotted it? 👇",
 "Wigan had a Civil War battle. ⚔️ 1651, Wigan Lane, and a monument most people drive straight past."],
// ---- Sun 6 ----
['park', 'park', '/places/mesnes-park/', [
  { t: 'hook', kick: 'Wigan tradition', h: 'Rub the shoe for luck.', sub: 'Mesnes Park, since 1878' },
  { t: 'cta', h: 'Have you rubbed it?' }],
 "Rub the shoe for luck. 🍀\n\nGenerations of Wiganers have rubbed the shoe of the Sir Francis Sharp Powell statue in Mesnes Park. You can see where it shines. The park opened in 1878, with a pavilion, bandstand and lake.\n\nHave you rubbed it? Tell us when you last did 👇",
 "Rub the shoe for luck. 🍀 Generations of Wiganers have done it in Mesnes Park. You can see where it shines. Have you?"],
['locks', 'canal', '/places/wigan-lock-flight/', [
  { t: 'hook', kick: 'Leeds and Liverpool Canal', h: '21 locks. 200 feet.', sub: 'One flight, right here.' },
  { t: 'fact', big: '127 miles', txt: 'The canal runs across the Pennines, finished in 1816.' },
  { t: 'fact', big: '21', txt: 'At Wigan, a flight of 21 locks lifts it about 200 feet.' },
  { t: 'fact', big: 'Coal', txt: 'Barges carried Wigan coal to mills, homes and the docks at Liverpool.' },
  { t: 'cta', h: 'A good towpath walk.' }],
 "21 locks. 200 feet. 🚤\n\nThe Leeds and Liverpool Canal runs 127 miles across the Pennines. At Wigan, a flight of 21 locks lifts it about 200 feet. Coal from Wigan's pits went by barge to mills, homes and the docks at Liverpool.\n\nIt's a great towpath walk. Have you done the whole flight? 👇",
 "21 locks. 200 feet. One flight. 🚤 Have you walked the whole Wigan flight?"],
['hall', 'paper', '/stories/#moats-halls-and-old-families', [
  { t: 'hook', kick: 'Medieval Wigan', h: 'Why did old halls have moats?', sub: 'Several still survive.' },
  { t: 'fact', big: '3 jobs', txt: 'A moat was defence, drainage and a sign of status, all at once.' },
  { t: 'list', h: 'Moats you can still see', items: ["Morley's Hall, Astley", 'New Hall, Astley', 'Winstanley', 'Gidlow Hall, Aspull', 'Arley Hall', 'The Moat House, Haigh'] },
  { t: 'cta', h: 'Read the story.' }],
 "Why did old halls have moats? 🏰\n\nMany of the borough's old families lived in halls ringed by a moat. A moat was defence, drainage and a sign of status all at once. Several survive as scheduled monuments: Morley's Hall and New Hall in Astley, Winstanley, Gidlow in Aspull, Arley Hall and the Moat House at Haigh.\n\nPlease view the private ones from public paths. The full story 👇",
 "Why did old halls have moats? 🏰 Swipe for the ones you can still see around Wigan. Please view the private ones from public paths."],
['mill', 'brick', '/places/trencherfield-mill/', [
  { t: 'hook', kick: 'Built 1907', h: 'One steam engine ran this whole mill.', sub: 'Trencherfield Mill' },
  { t: 'fact', big: '1907', txt: 'Trencherfield was built as a cotton spinning mill.' },
  { t: 'fact', big: '1 engine', txt: 'One enormous steam engine drove rope races to every floor.' },
  { t: 'fact', big: 'Restored', txt: "It's one of the most impressive survivors of the age of cotton." },
  { t: 'cta', h: 'See it on the map.' }],
 "One steam engine ran this whole mill. 🏭\n\nTrencherfield Mill was built in 1907 to spin cotton. One enormous steam engine drove rope races to every floor. Cotton and coal employed much of the town, and the restored engine is one of the most impressive survivors of that era.\n\nHave you seen it running? 👇",
 "One steam engine ran this whole mill. 🏭 Trencherfield, 1907. Have you seen it running?"],
// ---- Mon 7 ----
['phone', 'ink', '/', [
  { t: 'hook', kick: 'How it works', h: 'Explore. Find the pins. Collect points.', sub: 'The Magpye Map' },
  { t: 'list', h: 'In 4 steps', items: ['Open the map on your phone', 'Pick a red quest pin', 'Walk there and press Collect', 'Share a photo or a memory'] },
  { t: 'cta' }],
 "How the Magpye Map works 📱\n\n1️⃣ Open the map on your phone\n2️⃣ Pick a red quest pin\n3️⃣ Walk there and press Collect when you're close\n4️⃣ Share a photo or a memory for more points\n\nThe leaderboard resets every month, so anyone can top it. Start here 👇",
 "Explore. Find the pins. Collect points. 📱 Swipe for how it works. The leaderboard resets every month, so anyone can top it."],
['water', 'canal', '/places/wigan-flashes/', [
  { t: 'hook', kick: 'Ever wondered?', h: 'Why are there "flashes" in Wigan?', sub: 'The answer is under your feet.' },
  { t: 'fact', big: 'Coal', txt: 'Wigan sat on the Lancashire Coalfield, with pits all around the town.' },
  { t: 'fact', big: 'Sinking', txt: 'As the seams were worked out, the land above sank and filled with water.' },
  { t: 'fact', big: 'Wildlife', txt: 'Old pit yards are now reedbeds, woodland and nature reserves.' },
  { t: 'cta', h: 'Worth 200 points.' }],
 "Why are there \"flashes\" in Wigan? 🦆\n\nWigan sat on the Lancashire Coalfield. As the coal seams were worked out, the land above sank and filled with water. Where there were spoil heaps and pit yards, there are now reedbeds, woodland and rare birds.\n\nWigan Flashes is a quest site worth 200 points 👇",
 "Why are there \"flashes\" in Wigan? 🦆 The answer is under your feet."],
['cross', 'paper', '/places/mabs-cross/', [
  { t: 'hook', kick: 'A Wigan legend', h: "Mab's Cross and Lady Mabel.", sub: 'Standishgate, 1300s' },
  { t: 'fact', big: 'Gone', txt: 'Sir William Bradshaigh of Haigh was away for years, and thought dead.' },
  { t: 'fact', big: 'Remarried', txt: 'His wife, Lady Mabel, married again. Then he came home.' },
  { t: 'fact', big: 'Barefoot', txt: 'As penance, she walked barefoot from Haigh to the cross once a week.' },
  { t: 'cta', h: 'The cross still stands.' }],
 "Mab's Cross and Lady Mabel. 🕯️\n\nLegend says Sir William Bradshaigh of Haigh was away for years and thought dead, so his wife Lady Mabel married again. When he came home, she did penance by walking barefoot from Haigh to the cross once a week. The medieval cross still stands on Standishgate, and their effigies lie in Wigan Parish Church.\n\nDid you know this one? 👇",
 "Mab's Cross and Lady Mabel. 🕯️ Swipe for one of Wigan's oldest legends."],
['tunnel', 'ink', '/places/great-haigh-sough/', [
  { t: 'hook', kick: '17th century', h: 'There is a tunnel under Haigh.', sub: 'Great Haigh Sough' },
  { t: 'fact', big: '1653', txt: 'Sir Roger Bradshaigh had it dug to drain water from his coal and cannel pits.' },
  { t: 'fact', big: '17 years', txt: 'It took about 17 years to finish, in 1670.' },
  { t: 'fact', big: 'Protected', txt: 'Its portal is a scheduled monument: early mining engineering in Lancashire.' },
  { t: 'cta', h: 'Look for its markers.' }],
 "There's a tunnel under Haigh. ⛏️\n\nThe Great Haigh Sough was dug from 1653 to drain water from the coal and cannel pits of the Haigh estate. It took about 17 years to finish. Its portal is a scheduled monument, one of the earliest pieces of mining engineering in Lancashire.\n\nYou can still find its markers 👇",
 "There's a tunnel under Haigh, dug in 1653. ⛏️ It took 17 years."],
// ---- Tue 8 ----
['photos', 'paper', '/', [
  { t: 'hook', kick: 'Calling all Wiganers', h: 'Got an old photo of Wigan in a drawer?', sub: 'Put it back on the map.' },
  { t: 'cta', h: 'Add your memory.' }],
 "Got an old photo of Wigan in a drawer? 📷\n\nOld streets, pits, mills, shops, the canal, a family day out in the park. Add it to the Magpye Map at the place it was taken, with a line about who's in it and when. You get points for it, and the town gets its memory back.\n\nAdd yours here 👇",
 "Got an old photo of Wigan in a drawer? 📷 Put it back on the map, at the place it was taken. You get points for it."],
['hills', 'park', '/places/three-sisters/', [
  { t: 'hook', kick: 'Ashton-in-Makerfield', h: "These hills aren't natural.", sub: 'The Three Sisters' },
  { t: 'fact', big: 'Spoil', txt: 'They were colliery spoil heaps, the waste from the pits.' },
  { t: 'fact', big: 'Green', txt: 'They were landscaped into a recreation area.' },
  { t: 'cta', h: 'Have you climbed them?' }],
 "These hills in Ashton aren't natural. ⛰️\n\nThe Three Sisters were colliery spoil heaps. Today they're a recreation area, landscaped from the waste of the pits.\n\nHave you climbed all three? 👇",
 "These hills aren't natural. ⛰️ The Three Sisters were colliery spoil heaps. Have you climbed all three?"],
['mill', 'brick', '/places/', [
  { t: 'hook', kick: 'Leigh', h: '5 places in Leigh worth a look.', sub: 'All on the map.' },
  { t: 'list', h: 'Leigh', items: ['Leigh Spinners Mill', 'Pete Shelley Mural', 'Private Alfred Wilkinson VC', 'St Mary the Virgin', 'Leigh Cenotaph'] },
  { t: 'cta', h: 'Find them all.' }],
 "5 places in Leigh worth a look 🧡\n\n🏭 Leigh Spinners Mill: a huge Edwardian cotton mill with a volunteer-run heritage centre\n🎸 The Pete Shelley Mural: the Buzzcocks singer grew up in Leigh\n🎖️ Private Alfred Wilkinson VC: awarded the Victoria Cross in 1918\n⛪ St Mary the Virgin: a site of worship since medieval times\n🌹 Leigh Cenotaph\n\nWhich one have you not seen yet? 👇",
 "5 places in Leigh worth a look 🧡 Swipe for the list. Which one have you not seen yet?"],
['church', 'ink', '/places/st-oswald-and-st-edmund-arrowsmith/', [
  { t: 'hook', kick: 'Ashton-in-Makerfield', h: 'A church that keeps a saint\'s hand.', sub: 'St Edmund Arrowsmith' },
  { t: 'fact', big: '1628', txt: 'Edmund Arrowsmith was a Catholic priest when that was against the law. He was executed at Lancaster.' },
  { t: 'fact', big: 'The Holy Hand', txt: "His hand was kept as a relic. It's now at St Oswald's Church." },
  { t: 'fact', big: '1970', txt: 'He was made a saint.' },
  { t: 'cta', h: 'Read the full story.' }],
 "A church in Ashton keeps a saint's hand. ✋\n\nEdmund Arrowsmith was a Catholic priest at a time when that was against the law. He was executed at Lancaster in 1628. His hand was kept as a relic and is now at St Oswald's Church in Ashton-in-Makerfield. He was made a saint in 1970.\n\nThe full story 👇",
 "A church in Ashton keeps a saint's hand. ✋ The story of St Edmund Arrowsmith, 1628."],
// ---- Wed 9 ----
['statue', 'brick', '/places/billy-boston-statue/', [
  { t: 'hook', kick: 'Wigan legend', h: 'Billy Boston.', sub: 'Have you seen the statue?' },
  { t: 'cta', h: 'Find it on the map.' }],
 "Billy Boston. 🏉\n\nThe Wigan rugby league legend has his own statue in the town. Have you had your photo taken with it?\n\nPost it on the map and collect points 👇",
 "Billy Boston. 🏉 Wigan rugby league legend, with his own statue. Have you had your photo with it?"],
['headgear', 'ink', '/places/lancashire-mining-museum/', [
  { t: 'hook', kick: 'Astley Green', h: 'A survivor of the Lancashire coalfield.', sub: 'Lancashire Mining Museum' },
  { t: 'fact', big: 'Headgear', txt: 'The colliery headgear at Astley Green still stands.' },
  { t: 'fact', big: 'Steam', txt: 'Its steam winding engine is preserved inside.' },
  { t: 'fact', big: 'Survivor', txt: 'A survivor of the whole Lancashire coalfield.' },
  { t: 'cta', h: 'Plan a visit.' }],
 "A survivor of the Lancashire coalfield. ⛏️\n\nAt Astley Green, the colliery headgear still stands, and the steam winding engine is preserved. It's now the Lancashire Mining Museum.\n\nDid anyone in your family work down the pit? Tell us 👇",
 "The headgear still stands. ⛏️ Lancashire Mining Museum, Astley Green. Did anyone in your family work down the pit?"],
['pins', 'canal', '/places/', [
  { t: 'hook', kick: 'Quest sites', h: 'Want the big points?', sub: 'Start with these 4.' },
  { t: 'list', h: 'Quest sites', items: ['Wigan Pier Basin: 150', 'Wigan Flashes: 200', 'Low Hall Nature Reserve: 200', 'Amberswood: 200'] },
  { t: 'cta', h: 'Go and claim them.' }],
 "Want the big points? 🏆\n\nQuest sites are worth the most on the Magpye Map:\n🚤 Wigan Pier Basin: 150 points\n🦆 Wigan Flashes: 200 points\n🌾 Low Hall Nature Reserve: 200 points\n🌳 Amberswood: 200 points\n\nThe monthly leaderboard resets on the 1st. Get ahead 👇",
 "Want the big points? 🏆 Swipe for the 4 quest sites. The leaderboard resets every month."],
['chimney', 'paper', '/places/wall-hey-pit-chimney/', [
  { t: 'hook', kick: 'Rare survivor', h: 'This chimney kept miners breathing.', sub: 'Wall Hey Pit Chimney' },
  { t: 'fact', big: 'Fire', txt: 'A furnace at the bottom drew fresh air through the old coal pit.' },
  { t: 'fact', big: 'Rare', txt: 'Few of these ventilation chimneys survive.' },
  { t: 'cta', h: 'Have you seen it?' }],
 "This chimney kept miners breathing. 🔥\n\nWall Hey Pit Chimney is a rare surviving furnace ventilation chimney from an old coal pit. A fire at the bottom drew air up the chimney, pulling fresh air through the workings.\n\nHave you ever spotted it? 👇",
 "This chimney kept miners breathing. 🔥 A rare survivor from an old coal pit."],
// ---- Thu 10 ----
['hall', 'park', '/places/haigh-hall/', [
  { t: 'hook', kick: 'Haigh', h: 'Home of the Earls.', sub: 'Haigh Hall' },
  { t: 'cta', h: 'Woods, walks and history.' }],
 "Haigh Hall 🏛️\n\nThe Georgian hall of the Earls of Crawford and Balcarres, at the heart of Haigh Woodland Park. Walk up through the Plantations from the old gates on Wigan Lane.\n\nWhat's your favourite Haigh walk? 👇",
 "Haigh Hall 🏛️ The Georgian home of the Earls of Crawford and Balcarres. What's your favourite Haigh walk?"],
['hill', 'canal', '/places/', [
  { t: 'hook', kick: 'This weekend', h: '3 free places with a view.', sub: 'Get outside.' },
  { t: 'fact', big: '1', txt: 'Pennington Flash: bird hides and a country park.' },
  { t: 'fact', big: '2', txt: 'Billinge Hill: a beacon and views across the plain.' },
  { t: 'fact', big: '3', txt: 'Haigh Woodland Park: woods, walks and play.' },
  { t: 'cta', h: 'All on the map.' }],
 "3 free places with a view this weekend 👀\n\n1️⃣ Pennington Flash: bird hides and a country park\n2️⃣ Billinge Hill: a beacon and views across the plain\n3️⃣ Haigh Woodland Park: woods, walks and play\n\nTag who you're taking 👇",
 "3 free places with a view this weekend 👀 Tag who you're taking."],
['church', 'paper', '/places/wigan-parish-church/', [
  { t: 'hook', kick: 'Town centre', h: "One of Wigan's oldest corners.", sub: 'All Saints and around' },
  { t: 'list', h: 'Look for', items: ['All Saints, the ancient parish church', 'The effigies of Sir William and Lady Mabel', 'The war memorial by Sir Giles Gilbert Scott', 'The Old Bluecoat School nearby'] },
  { t: 'cta', h: 'Take a look.' }],
 "One of Wigan's oldest corners ⛪\n\nAll Saints, the town's ancient parish church, stands on a site used for worship since medieval times. Inside are the effigies of Sir William and Lady Mabel Bradshaigh. Outside is the war memorial, designed by Sir Giles Gilbert Scott. And the old Bluecoat charity school is just nearby.\n\nHave you been inside? 👇",
 "One of Wigan's oldest corners ⛪ Swipe for 4 things to look for around All Saints."],
['water', 'park', '/places/pennington-flash/', [
  { t: 'hook', kick: 'Leigh', h: 'This lake was made by the mines.', sub: 'Pennington Flash' },
  { t: 'fact', big: 'Sank', txt: 'The ground sank over old coal workings and filled with water.' },
  { t: 'fact', big: 'Birds', txt: "Now it's a country park with bird hides." },
  { t: 'fact', big: 'The Point', txt: 'Walk out to The Point for the view across the water.' },
  { t: 'cta', h: 'Go this weekend.' }],
 "This lake was made by the mines. 🦢\n\nPennington Flash formed as the ground sank over old coal workings. Now it's a country park with bird hides, and The Point looks right out across the water.\n\nWhat's the best thing you've spotted there? 👇",
 "This lake was made by the mines. 🦢 Pennington Flash. What's the best thing you've spotted there?"],
// ---- Fri 11 ----
['pins', 'brick', '/', [
  { t: 'hook', kick: 'Go on then', h: "Tell me you're from Wigan without telling me." },
  { t: 'cta', h: 'Comments are open.' }],
 "Tell me you're from Wigan without telling me you're from Wigan. 👇\n\nWe'll start: you've rubbed a shoe in Mesnes Park for luck.\n\nAnd if you want to know your town even better, there are 70+ places on the map 👇",
 "Tell me you're from Wigan without telling me you're from Wigan. 👇 We'll start: you've rubbed a shoe in Mesnes Park for luck."],
['hill', 'ink', '/places/billinge-hill/', [
  { t: 'hook', kick: 'Billinge', h: 'One of the highest points around Wigan.', sub: 'Billinge Hill' },
  { t: 'fact', big: 'Beacon', txt: 'There is a beacon on top.' },
  { t: 'fact', big: 'The view', txt: 'On a clear day you can see right across the plain.' },
  { t: 'cta', h: 'Go up on a clear day.' }],
 "One of the highest points around Wigan. ⛰️\n\nBillinge Hill has a beacon on top and views right across the plain. Best on a clear day.\n\nHave you been up? 👇",
 "One of the highest points around Wigan. ⛰️ Billinge Hill. Have you been up on a clear day?"],
['headgear', 'ink', '/places/', [
  { t: 'hook', kick: 'We remember', h: 'Wigan was built on coal.', sub: 'The pits are remembered here.' },
  { t: 'list', h: 'Pit memorials', items: ['Golborne Colliery Memorial', 'Garswood Hall Collieries Memorial', 'Gin Pit Colliery Wheel', 'Mosley Common Colliery Wheel', 'Standish Mining Sculpture'] },
  { t: 'cta', h: 'Find them on the map.' }],
 "Wigan was built on coal. 🖤\n\nThe pits are gone, but they're remembered:\n⛏️ Golborne Colliery Memorial\n⛏️ Garswood Hall Collieries Memorial\n⛏️ Gin Pit Colliery Wheel\n⛏️ Mosley Common Colliery Wheel\n⛏️ Standish Mining Sculpture\n\nDid someone in your family work at one of them? Tell us their pit 👇",
 "Wigan was built on coal. 🖤 Swipe for the pit memorials across the borough. Did someone in your family work at one?"],
['pins', 'brick', '/', [
  { t: 'hook', kick: 'Week one', h: 'How many have you been to?', sub: 'Count them.' },
  { t: 'list', h: 'This week we showed you', items: ['Wigan Pier', 'The Wigan Lock Flight', 'Trencherfield Mill', "Mab's Cross", 'Three Sisters', 'Pennington Flash', 'Billinge Hill'] },
  { t: 'cta', h: '70+ more on the map.' }],
 "How many have you been to? 🗺️\n\nWigan Pier, the Lock Flight, Trencherfield Mill, Mab's Cross, the Three Sisters, Pennington Flash, Billinge Hill…\n\nDrop your score out of 7 below. Then go and find the other 70 👇",
 "How many have you been to? 🗺️ Drop your score out of 7 below."],
];

let reelN = 0, postN = 0;
const POSTS = RAW.map(([art, theme, page, slides, fb, ig], i) => {
  const [date, day] = DAYS[Math.floor(i / 4)], [time, kind] = SLOTS[i % 4];
  const id = 'p' + String(i + 1).padStart(2, '0');
  const set = 'ABC'[kind === 'reel' ? reelN++ % 3 : postN++ % 3];
  const link = SITE + page.replace(/(#.*)?$/, m => '?s=' + id + m);
  return { id, date, day, time, kind, art, theme, page, slides, set, link,
    fb: fb + '\n' + link + '\n\n' + TAGS[set],
    ig: ig + '\n\n🔗 themagpyemap.co.uk (link in bio)\n\n' + TAGS[set] };
});
if (typeof module !== 'undefined') module.exports = { POSTS, TAGS };
