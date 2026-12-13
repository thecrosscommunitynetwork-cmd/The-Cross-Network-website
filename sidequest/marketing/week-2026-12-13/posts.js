// Week of Sun 13 to Sat 19 Dec 2026: 4 posts a day on Facebook and Instagram, two of them Reels.
// Facts come only from the site's own place pages (sidequest/site/dist/places/<place>/index.html).
// Legends are always labelled as legends. Times are UK time (GMT in December, the same as UTC).
// Every link carries ?s=<post id> so the site can count which post sent people (see /api/visits).
// Photos: src/haigh1.jpg and src/haigh2.jpg are Steve's member photos of Haigh Hall (social media permission given);
// src/trencher.jpg is a staff photo from the "Your photos and drone footage" box. They are shown whole, never cropped
// or edited, and kept out of git (src/ is in .gitignore).
const SITE = 'https://themagpyemap.co.uk';
// Hashtag sets from hashtags.md (#MagpyeMap plus up to 4 more).
const TAGS = {
  hist: '#MagpyeMap #LocalHistory #Nostalgia #OldPhotos #Wigan',
  her: '#MagpyeMap #Heritage #HistoricEngland #HiddenGems #NorthWestEngland',
  walk: '#MagpyeMap #WalksNearMe #DaysOut #HiddenGems #NorthWestEngland',
  folk: '#MagpyeMap #Folklore #GhostStories #BritishFolklore #HauntedPlaces',
  mem: '#MagpyeMap #WarMemorial #LestWeForget #LocalHistory #Heritage',
  canal: '#MagpyeMap #IndustrialHeritage #Canals #LocalHistory #Heritage',
  anc: '#MagpyeMap #AncientBritain #StoneCircle #Cumbria #Heritage',
  lost: '#MagpyeMap #AbandonedPlaces #LostPlaces #Heritage #HiddenGems',
};
// Calls to action from hashtags.md, rotated so every post ends with one.
const CTA = [
  "Do you remember it? Join the Magpye Map, it's FREE, and add your own story.",
  'Got an old photo of this place? Add it to the map, it\'s FREE to join.',
  "Tag someone who'd love this, then find hundreds more hidden places on the map (free).",
  'Which hidden place should we feature next? Tell us in the comments.',
  'Save this for your next walk. 👣',
];
const DAYS = [['2026-12-13', 'Sun 13 Dec'], ['2026-12-14', 'Mon 14 Dec'], ['2026-12-15', 'Tue 15 Dec'], ['2026-12-16', 'Wed 16 Dec'],
  ['2026-12-17', 'Thu 17 Dec'], ['2026-12-18', 'Fri 18 Dec'], ['2026-12-19', 'Sat 19 Dec']];
const SLOTS = [['07:45', 'post'], ['12:15', 'reel'], ['17:15', 'post'], ['19:45', 'reel']];
const LEGEND = 'Legends are stories handed down over the years, not proven history.';

// [art, theme, page, tags, cta, slides, facebook text, instagram text]
// Slide types: hook {kick,h,sub} · fact {big,txt} · list {h,items} · photo {h,src,cap} · cta {h}
const RAW = [
// ---- Sun 13 ----
['hall', 'park', '/places/haigh-hall/', 'her', 1, [
  { t: 'hook', kick: 'Members\' photos', h: 'Haigh Hall on a winter morning.', sub: 'Haigh Woodland Park' },
  { t: 'photo', src: 'src/haigh1.jpg', cap: '📸 Steve' },
  { t: 'fact', big: '1827', txt: 'The present hall was built between about 1827 and 1840, for the Earls of Crawford and Balcarres.' },
  { t: 'photo', src: 'src/haigh2.jpg', cap: '📸 Steve: the canal near the hall' },
  { t: 'fact', big: '1947', txt: 'The hall and park were sold to Wigan Corporation in 1947.' },
  { t: 'cta', h: 'Add your photo too.' }],
 "Haigh Hall on a winter morning. 🏛️📸 Steve\n\nHaigh was the home of the Bradshaigh family from the Middle Ages, then passed by marriage to the Earls of Crawford and Balcarres. The present hall was built between about 1827 and 1840, and the 24th Earl is said to have designed much of it himself. The hall and park were sold to Wigan Corporation in 1947.",
 "Haigh Hall on a winter morning. 🏛️📸 Steve\n\nBuilt about 1827 to 1840 for the Earls of Crawford and Balcarres, sold to Wigan in 1947. Swipe for the canal close by."],
['hall', 'paper', '/places/hoghton-tower/', 'folk', 2, [
  { t: 'hook', kick: 'Between Preston and Blackburn', h: 'The house where beef was knighted?', sub: 'Hoghton Tower' },
  { t: 'fact', big: '1560s', txt: 'Thomas Hoghton built this fortified manor house on a hilltop in the 1560s.' },
  { t: 'fact', big: 'Family', txt: 'The Hoghton family has lived here for centuries.' },
  { t: 'fact', big: '1617', txt: 'King James I came to stay in 1617.' },
  { t: 'fact', big: 'Sir Loin', txt: 'The story goes he liked a joint of beef so much that he knighted it: Sir Loin.' },
  { t: 'cta', h: 'A legend, not proven history.' }],
 "The house where beef was knighted? 🥩👑\n\nHoghton Tower is a fortified manor house on a hilltop between Preston and Blackburn, built in the 1560s by Thomas Hoghton. King James I stayed here in 1617, and the story goes he enjoyed a joint of beef so much that he knighted it, calling it Sir Loin. (" + LEGEND + ")",
 "The house where beef was knighted? 🥩👑 Hoghton Tower, 1617. The story of Sir Loin."],
['mill', 'brick', '/places/haigh-windmill/', 'her', 2, [
  { t: 'hook', kick: 'Haigh', h: "This windmill never ground any corn.", sub: 'Haigh Windmill, School Lane' },
  { t: 'fact', big: '1840s', txt: 'It was built in the 1840s to pump water for the Haigh Brewery nearby.' },
  { t: 'fact', big: 'Rare', txt: "It's one of very few windmills left in the Wigan area, and a listed building." },
  { t: 'cta', h: 'Spot it on your next walk.' }],
 "This windmill never ground any corn. 🌬️\n\nHaigh Windmill was built in the 1840s to pump water for the Haigh Brewery nearby. It's one of very few windmills left in the Wigan area, and the white tower is a protected listed building on the edge of the country park.",
 "This windmill never ground any corn. 🌬️ It pumped water for a brewery. Haigh Windmill, 1840s."],
['hills', 'ink', '/places/pendle-hill/', 'folk', 0, [
  { t: 'hook', kick: 'Folklore & Legends', h: 'The hill of the Pendle witches.', sub: 'Pendle Hill, Lancashire' },
  { t: 'fact', big: '557m', txt: 'Pendle stands alone above the Ribble Valley, and you can see it for miles.' },
  { t: 'fact', big: '1612', txt: 'A group of local people, mostly women, were accused of witchcraft. Ten were hanged at Lancaster.' },
  { t: 'fact', big: '1652', txt: 'George Fox climbed Pendle and had a vision that led him to found the Quakers.' },
  { t: 'fact', big: 'Halloween', txt: 'Every Halloween, people climb the hill in memory of the Pendle witches.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "The hill of the Pendle witches. 🌕\n\nPendle Hill rises to 557 metres above the Ribble Valley. In 1612 a group of local people, mostly women, were accused of witchcraft, and ten were hanged at Lancaster. Every Halloween people climb the hill in their memory. And in 1652 George Fox had a vision up here that led to the Quakers.",
 "The hill of the Pendle witches. 🌕 1612, ten hanged at Lancaster, and a hill people still climb in their memory."],
// ---- Mon 14 ----
['shop', 'brick', '/places/museum-of-wigan-life/', 'hist', 1, [
  { t: 'hook', kick: 'Library Street', h: "Wigan's first free library.", sub: 'Now the Museum of Wigan Life' },
  { t: 'fact', big: '1878', txt: 'It opened in 1878, paid for by Thomas Taylor, a local cotton mill owner and MP.' },
  { t: 'fact', big: 'Gothic', txt: 'The building was designed by the Victorian architect Alfred Waterhouse.' },
  { t: 'list', h: 'Inside today', items: ['Coal mining', 'Cotton', 'Rugby league', 'Everyday Wigan life', 'The archives'] },
  { t: 'cta', h: 'Plan a visit.' }],
 "Wigan's first free library. 📚\n\nThe Museum of Wigan Life is in Wigan's first free public library, a Gothic-style building by the Victorian architect Alfred Waterhouse. It opened in 1878, paid for by Thomas Taylor, a local cotton mill owner and MP. Today it tells the story of the borough: coal, cotton, rugby league and the everyday lives of Wiganers.",
 "Wigan's first free library. 📚 Opened 1878, now the Museum of Wigan Life. Swipe for what's inside."],
['tunnel', 'canal', '/places/sankey-viaduct/', 'canal', 2, [
  { t: 'hook', kick: 'Earlestown', h: 'Maybe the oldest major railway viaduct in the world.', sub: 'Sankey Viaduct' },
  { t: 'fact', big: '1830', txt: 'It opened in 1830 on the Liverpool and Manchester Railway.' },
  { t: 'fact', big: 'First', txt: "That was the world's first inter-city passenger railway." },
  { t: 'fact', big: 'Stephenson', txt: 'George Stephenson built the viaduct.' },
  { t: 'fact', big: '9 arches', txt: 'Its nine arches carry trains 21 metres above the Sankey Canal.' },
  { t: 'fact', big: 'Masts', txt: 'High enough for the masts of sailing barges to pass underneath.' },
  { t: 'cta', h: 'See it on the map.' }],
 "Maybe the oldest major railway viaduct in the world. 🚂\n\nGeorge Stephenson built the Sankey Viaduct for the Liverpool and Manchester Railway, the world's first inter-city passenger railway, which opened in 1830. Its nine arches carry trains 21 metres above the Sankey Canal: high enough for the masts of sailing barges.",
 "Maybe the oldest major railway viaduct in the world. 🚂 Sankey Viaduct, 1830. Watch to the end for why it's so tall."],
['hall', 'paper', '/places/winstanley-hall/', 'lost', 0, [
  { t: 'hook', kick: 'Heritage at Risk', h: 'A goldsmith bought this hall in 1596.', sub: 'Winstanley Hall' },
  { t: 'fact', big: '1560s', txt: 'Winstanley Hall was built in the 1560s by the Winstanley family.' },
  { t: 'fact', big: '400 years', txt: 'James Bankes, a London goldsmith and banker, bought it in 1596. His family lived here for nearly 400 years.' },
  { t: 'fact', big: 'Empty', txt: 'It has stood empty for many years and is on the national Heritage at Risk register.' },
  { t: 'cta', h: 'Private: view from public paths.' }],
 "A London goldsmith bought this hall in 1596. 🏚️\n\nWinstanley Hall was built in the 1560s by the Winstanley family. James Bankes, a goldsmith and banker, bought it in 1596, and the Bankes family lived here for nearly 400 years. It has stood empty for many years and is now on the national Heritage at Risk register. It's a private estate, so view it from public paths.",
 "A London goldsmith bought this hall in 1596. 🏚️ Now it's on the Heritage at Risk register. Winstanley Hall."],
['monument', 'ink', '/places/private-alfred-wilkinson-vc/', 'mem', 0, [
  { t: 'hook', kick: 'We remember', h: 'Two local men. Two Victoria Crosses.', sub: 'Wigan and Leigh' },
  { t: 'fact', big: '1917', txt: 'Thomas Woodcock of Wigan won the VC with the Irish Guards in Belgium, rescuing a wounded comrade under heavy fire.' },
  { t: 'fact', big: '1918', txt: 'He was killed in action the next year. A memorial keeps his name in his home town.' },
  { t: 'fact', big: '1918', txt: 'Alfred Wilkinson of Leigh won the VC with the Manchester Regiment, carrying messages under machine-gun fire after other runners had been killed.' },
  { t: 'fact', big: 'Home', txt: 'He came home and worked in the coal industry. He died in 1940 in an accident at a colliery near Leigh.' },
  { t: 'fact', big: 'Statue', txt: 'Today a statue of Alfred Wilkinson stands in Leigh.' },
  { t: 'cta', h: 'Find both on the map.' }],
 "Two local men. Two Victoria Crosses. 🎖️\n\nThomas Woodcock of Wigan won the VC in 1917 with the Irish Guards, rescuing a wounded comrade under heavy fire. He was killed in action in 1918.\n\nAlfred Wilkinson of Leigh won the VC in 1918 with the Manchester Regiment, carrying messages across open ground under machine-gun fire. He came home, worked in the coal industry, and died in 1940 in a colliery accident near Leigh. His statue stands in Leigh.",
 "Two local men. Two Victoria Crosses. 🎖️ Thomas Woodcock of Wigan and Alfred Wilkinson of Leigh. We remember them."],
// ---- Tue 15 ----
['church', 'paper', '/places/st-wilfrids-standish/', 'her', 1, [
  { t: 'hook', kick: 'Standish', h: 'An Elizabethan church, still standing.', sub: "St Wilfrid's, Grade I listed" },
  { t: 'fact', big: '1582', txt: 'It was rebuilt between 1582 and 1584, in the reign of Elizabeth I.' },
  { t: 'fact', big: 'Look up', txt: 'The roof timbers and pillars inside are those of the 1580s.' },
  { t: 'fact', big: 'Memorials', txt: 'It is full of memorials to the Standish family of Standish Hall.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "An Elizabethan church, still standing. ⛪\n\nSt Wilfrid's in Standish was rebuilt between 1582 and 1584, in the reign of Elizabeth I, on a much older church site. The roof timbers and pillars inside are those of the 1580s, and it's full of memorials to the Standish family of Standish Hall. It's listed Grade I, one of the finest Elizabethan churches in Lancashire.",
 "An Elizabethan church, still standing. ⛪ St Wilfrid's, Standish, rebuilt 1582 to 1584. Have you been inside?"],
['locks', 'canal', '/places/anderton-boat-lift/', 'canal', 3, [
  { t: 'hook', kick: 'Cheshire', h: 'A lift for boats.', sub: 'The Anderton Boat Lift, 1875' },
  { t: 'fact', big: '15m', txt: 'It lifts boats 15 metres between the River Weaver and the Trent and Mersey Canal.' },
  { t: 'fact', big: '1875', txt: 'Designed by Edwin Clark, it was the first major boat lift of its kind in the world.' },
  { t: 'fact', big: 'Tanks', txt: 'Boats ride up and down in giant tanks full of water.' },
  { t: 'fact', big: '1983', txt: 'It carried salt and chemical traffic for decades, fell out of use in 1983 and was restored in 2002.' },
  { t: 'fact', big: 'Nickname', txt: 'People call it the Cathedral of the Canals.' },
  { t: 'cta', h: 'A day out from Wigan.' }],
 "A lift for boats. ⛴️\n\nThe Anderton Boat Lift opened in 1875 to lift boats 15 metres between the River Weaver and the Trent and Mersey Canal. Designed by Edwin Clark, it was the first major boat lift of its kind in the world: boats ride in giant water-filled tanks. It fell out of use in 1983, was restored in 2002, and people call it the Cathedral of the Canals.",
 "A lift for boats. ⛴️ The Anderton Boat Lift, 1875: the Cathedral of the Canals."],
['photos', 'brick', '/places/trencherfield-mill/', 'hist', 1, [
  { t: 'hook', kick: 'Calling all Wiganers', h: 'Got old photos of Trencherfield Mill?', sub: 'We want them on the map.' },
  { t: 'photo', src: 'src/trencher.jpg', cap: 'Trencherfield Mill today' },
  { t: 'fact', big: '1907', txt: 'Built as a cotton spinning mill, powered by one enormous steam engine.' },
  { t: 'cta', h: 'Add your old photo.' }],
 "Got old photos of Trencherfield Mill? 📷\n\nThis is the mill today. It was built in 1907 as a cotton spinning mill, powered by one enormous steam engine driving rope races to every floor, and cotton and coal employed much of the town.\n\nIf you or your family worked there, or you've got an old photo of it, we'd love to put it back on the map.",
 "Got old photos of Trencherfield Mill? 📷 This is the mill today. We want to see it through your family's eyes."],
['church', 'ink', '/places/chowbent-unitarian-chapel/', 'hist', 2, [
  { t: 'hook', kick: 'Atherton', h: 'The minister who led his congregation to battle.', sub: 'Chowbent Chapel' },
  { t: 'fact', big: '1715', txt: 'The minister, James Wood, led a band of Chowbent men to fight the Jacobite army at the Battle of Preston.' },
  { t: 'fact', big: '"General"', txt: 'After that he became known as "General" Wood.' },
  { t: 'fact', big: '1721', txt: 'The chapel was built in 1721 for a congregation of Dissenters, now Unitarians.' },
  { t: 'fact', big: 'Still here', txt: "It's one of the oldest chapels of its kind in the North West, and still in use." },
  { t: 'cta', h: 'Find it on the map.' }],
 "The minister who led his congregation to battle. ⚔️⛪\n\nIn 1715 James Wood, minister at Chowbent in Atherton, led a band of local men to fight the Jacobite army at the Battle of Preston. He became known as \"General\" Wood. His congregation built Chowbent Chapel in 1721, and it's still in use: one of the oldest chapels of its kind in the North West.",
 "The minister who led his congregation to battle. ⚔️ \"General\" Wood of Chowbent, 1715."],
// ---- Wed 16 ----
['water', 'park', '/places/low-hall-nature-reserve/', 'walk', 4, [
  { t: 'hook', kick: 'Platt Bridge', h: 'Mining land, given back to nature.', sub: 'Low Hall Nature Reserve' },
  { t: 'fact', big: 'Coal', txt: 'Like much of the land between Wigan and Leigh, it was once worked for coal.' },
  { t: 'fact', big: 'Birds', txt: 'Now it has pools, reedbeds and woodland, with birdlife all year round.' },
  { t: 'fact', big: '200 pts', txt: "It's a quest site: get close with the app open and tap Collect." },
  { t: 'cta', h: 'Good for a winter walk.' }],
 "Mining land, given back to nature. 🦆\n\nLow Hall Nature Reserve takes its name from an old hall that stood nearby. Like much of the land between Wigan and Leigh, it was worked for coal. When mining ended the ground was left to recover, and now there are pools, reedbeds and woodland on the edge of the Wigan Flashes, with birds all year round. It's also a quest site on the map: 200 points when you get there.",
 "Mining land, given back to nature. 🦆 Low Hall, Platt Bridge. A good one for a winter walk."],
['cross', 'ink', '/places/castlerigg-stone-circle/', 'anc', 0, [
  { t: 'hook', kick: 'Ancient Britain', h: 'A stone circle you can never count.', sub: 'Castlerigg, near Keswick' },
  { t: 'fact', big: '5,000', txt: 'Castlerigg was raised about 5,000 years ago, one of the earliest stone circles in Britain.' },
  { t: 'fact', big: '38', txt: 'It has 38 stones, with a rectangle of stones inside the ring.' },
  { t: 'fact', big: 'Fells', txt: 'It stands on a plateau ringed by the fells.' },
  { t: 'fact', big: 'Legend', txt: 'They say the stones can\'t be counted: you get a different number each time.' },
  { t: 'fact', big: 'Free', txt: "It's looked after by the National Trust and free to visit." },
  { t: 'cta', h: 'Try counting them yourself.' }],
 "A stone circle you can never count. 🪨\n\nCastlerigg, above Keswick, was raised about 5,000 years ago: one of the earliest stone circles in Britain. It has 38 stones, with a rectangle of stones inside, on a plateau ringed by the fells. Legend says you'll get a different number every time you count them. (" + LEGEND + ")",
 "A stone circle you can never count. 🪨 Castlerigg, about 5,000 years old. Have you tried?"],
['mill', 'brick', '/places/leigh-spinners-mill/', 'her', 1, [
  { t: 'hook', kick: 'Leigh', h: 'One of the last great cotton mills.', sub: 'Leigh Spinners Mill' },
  { t: 'fact', big: '1913', txt: 'It was built in two halves between about 1913 and 1925, at the very end of the age of Lancashire cotton.' },
  { t: 'fact', big: 'Engine', txt: 'Its steam engine is still in place.' },
  { t: 'fact', big: 'Today', txt: 'A community trust is bringing it back into use for arts, sport and small businesses.' },
  { t: 'cta', h: 'Did your family work there?' }],
 "One of the last great cotton mills. 🏭\n\nLeigh Spinners Mill was built in two halves between about 1913 and 1925, at the very end of the great age of Lancashire cotton. Its steam engine is still in place, and it's a highly graded listed building. Today a community trust run by volunteers is bringing it back into use for arts, sport and small businesses.",
 "One of the last great cotton mills. 🏭 Leigh Spinners, 1913 to 1925, steam engine still in place."],
['water', 'canal', '/places/mardale-green-drowned-village/', 'lost', 3, [
  { t: 'hook', kick: 'Lost & Disappearing Places', h: 'Two villages drowned to give us water.', sub: 'Mardale Green and Capel Celyn' },
  { t: 'fact', big: '1930s', txt: 'Mardale Green in Cumbria was flooded to make Haweswater, supplying water to Manchester.' },
  { t: 'fact', big: 'Dry years', txt: 'In dry summers, when the water is low, its walls and the old bridge come back.' },
  { t: 'fact', big: '1965', txt: 'Capel Celyn, a Welsh-speaking farming village near Bala, was flooded to supply water to Liverpool.' },
  { t: 'fact', big: 'Remember', txt: '"Cofiwch Dryweryn", Remember Tryweryn, is still painted on walls across Wales.' },
  { t: 'cta', h: 'Both are on the map.' }],
 "Two villages drowned to give the North West its water. 💧\n\nMardale Green in Cumbria was flooded in the 1930s to make Haweswater reservoir for Manchester. In dry summers its walls and old bridge come back out of the water.\n\nCapel Celyn, a Welsh-speaking village near Bala, was flooded in 1965 to supply Liverpool. \"Cofiwch Dryweryn\", Remember Tryweryn, is still painted on walls across Wales.",
 "Two villages drowned to give us water. 💧 Mardale Green and Capel Celyn. Have you seen the walls in a dry summer?"],
// ---- Thu 17 ----
['chimney', 'ink', '/places/kirkless-hall/', 'hist', 0, [
  { t: 'hook', kick: 'Between Wigan and Aspull', h: 'An old hall that outlived an ironworks.', sub: 'Kirkless Hall' },
  { t: 'fact', big: 'Iron', txt: 'In the 1800s the land around it held the huge ironworks of the Wigan Coal and Iron Company.' },
  { t: 'fact', big: 'Gone', txt: 'The furnaces and chimneys have gone. The timber-framed hall survives.' },
  { t: 'cta', h: 'Did your family work there?' }],
 "An old hall that outlived an ironworks. 🔥\n\nKirkless Hall is a timber-framed house near the canal at Kirkless. In the 1800s the land around it became home to the ironworks of the Wigan Coal and Iron Company, once one of the largest in Britain. The furnaces and chimneys have gone, but the hall survives.",
 "An old hall that outlived an ironworks. 🔥 Kirkless Hall. Did anyone in your family work at the iron works?"],
['hall', 'paper', '/places/rufford-old-hall/', 'her', 4, [
  { t: 'hook', kick: 'Rufford, Lancashire', h: 'Did Shakespeare perform here?', sub: 'Rufford Old Hall' },
  { t: 'fact', big: '1530s', txt: 'Sir Robert Hesketh built the hall in the 1530s.' },
  { t: 'fact', big: 'Rare', txt: 'Its great hall has a carved wooden screen that can be moved, and a hammerbeam roof.' },
  { t: 'fact', big: '1936', txt: 'The Hesketh family lived here until 1936, when they gave it to the National Trust.' },
  { t: 'fact', big: 'Tradition', txt: 'A young William Shakespeare is said to have spent time with the nearby Hoghton household.' },
  { t: 'fact', big: 'Legend', txt: 'Some believe he performed in this very hall. It is a legend, not proven history.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "Did Shakespeare perform here? 🎭\n\nRufford Old Hall was built in the 1530s by Sir Robert Hesketh. Its great hall has a rare carved wooden screen that can be moved, and a hammerbeam roof. The Heskeths lived here until 1936, when they gave it to the National Trust. Tradition says a young Shakespeare spent time in the Hoghton household, and some believe he performed in this hall. (" + LEGEND + ")",
 "Did Shakespeare perform here? 🎭 Rufford Old Hall, 1530s. The legend, and what we know."],
['church', 'paper', '/places/upholland-priory/', 'folk', 3, [
  { t: 'hook', kick: 'Up Holland', h: 'A priory, and a highwayman\'s grave.', sub: 'Upholland Priory' },
  { t: 'fact', big: '1319', txt: 'Benedictine monks founded the priory in 1319. Its church is now the parish church.' },
  { t: 'fact', big: '1815', txt: 'The highwayman George Lyon, hanged at Lancaster in 1815, is buried in the churchyard.' },
  { t: 'cta', h: 'Local stories still told.' }],
 "A priory, and a highwayman's grave. 🏴‍☠️\n\nUpholland Priory was founded in 1319 for Benedictine monks. Its church survives as the parish church of St Thomas the Martyr, with the priory ruins beside it. The highwayman George Lyon, hanged at Lancaster in 1815, is buried in the churchyard, and stories about him and his gang are still told in the village.",
 "A priory, and a highwayman's grave. 🏴‍☠️ Upholland. Have you heard the George Lyon stories?"],
['hill', 'park', '/places/rivington-pike/', 'walk', 4, [
  { t: 'hook', kick: 'Above Horwich', h: 'A tower on the hill, and a garden of ruins.', sub: 'Rivington Pike' },
  { t: 'fact', big: '1733', txt: 'The stone tower on the summit was built in 1733 as a hunting lodge.' },
  { t: 'fact', big: '1588', txt: 'Tradition says a beacon here was lit to warn of the Spanish Armada.' },
  { t: 'list', h: "Below it: Lord Leverhulme's gardens", items: ['Terraced gardens', 'Ruined follies', 'A Japanese garden', 'The Pigeon Tower'] },
  { t: 'fact', big: 'Good Friday', txt: 'Locals have a tradition of climbing the Pike on Good Friday.' },
  { t: 'cta', h: 'Views to the coast.' }],
 "A tower on the hill, and a garden of ruins. ⛰️\n\nThe tower on Rivington Pike was built in 1733 as a hunting lodge, and tradition says a beacon here warned of the Spanish Armada in 1588. Below it are the terraced gardens of Lord Leverhulme, the soap magnate, with ruined follies, a Japanese garden and the Pigeon Tower. Locals climb the Pike every Good Friday.",
 "A tower on the hill, and a garden of ruins. ⛰️ Rivington Pike. Save this for a clear day."],
// ---- Fri 18 ----
['hall', 'brick', '/places/damhouse/', 'her', 0, [
  { t: 'hook', kick: 'Astley', h: 'A 17th-century house, saved by its community.', sub: 'Damhouse' },
  { t: 'fact', big: 'Mort', txt: 'It was built for the Mort family, major landowners in Astley.' },
  { t: 'fact', big: 'Hospital', txt: 'It later became part of Astley Hospital.' },
  { t: 'fact', big: 'Today', txt: 'A local trust has restored it. There is a café and gardens.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "A 17th-century house, saved by its community. 🏡\n\nDamhouse in Astley was built in the 17th century for the Mort family, major landowners in the area. It later became part of Astley Hospital. A local trust has restored it, and now it's a community centre with a café and gardens.",
 "A 17th-century house, saved by its community. 🏡 Damhouse, Astley. Have you had a brew there?"],
['monument', 'ink', '/places/battle-of-winwick/', 'folk', 3, [
  { t: 'hook', kick: 'Forgotten Frontlines', h: 'A Civil War battle, just south of Wigan.', sub: 'Winwick, 19 August 1648' },
  { t: 'fact', big: '1648', txt: "Days after the Battle of Preston, Oliver Cromwell's army caught the retreating Scottish Royalist army." },
  { t: 'fact', big: 'Red Bank', txt: 'They fought in a narrow lane near Winwick. The battle is also called Red Bank.' },
  { t: 'fact', big: '1,000+', txt: 'More than a thousand men are said to have been killed, and many more taken prisoner.' },
  { t: 'fact', big: 'The pig', txt: "Winwick church tower has a carved pig. Legend says a pig moved the church's stones by night." },
  { t: 'fact', big: 'Legend', txt: 'It carried them to the spot where St Oswald was killed, and the church was built there.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "A Civil War battle, just south of Wigan. ⚔️\n\nOn 19 August 1648, days after the Battle of Preston, Oliver Cromwell's army caught the retreating Scottish Royalist army in a narrow lane near Winwick. More than a thousand men are said to have been killed.\n\nAnd look up at Winwick church: there's a pig carved on the tower. Legend says a pig carried the stones by night to the spot where St Oswald was killed. (" + LEGEND + ")",
 "A Civil War battle, just south of Wigan. ⚔️ Winwick, 1648. And a legend about a pig."],
['woods', 'park', '/places/borsdane-wood/', 'walk', 4, [
  { t: 'hook', kick: 'Hindley', h: 'An ancient wood the mines missed.', sub: 'Borsdane Wood' },
  { t: 'fact', big: 'Old', txt: 'It is ancient woodland in a steep valley along Borsdane Brook, between Hindley and Westhoughton.' },
  { t: 'fact', big: 'Trees', txt: 'It escaped the mining all around it, and still has old oak and beech trees.' },
  { t: 'cta', h: 'Bluebells in spring.' }],
 "An ancient wood the mines missed. 🌳\n\nBorsdane Wood is ancient woodland in a steep valley along Borsdane Brook, between Hindley and Westhoughton. It escaped the mining all around it, and still has old oak and beech trees, and bluebells in spring.",
 "An ancient wood the mines missed. 🌳 Borsdane Wood, Hindley. Save it for your next walk."],
['tunnel', 'canal', '/places/lune-aqueduct/', 'canal', 2, [
  { t: 'hook', kick: 'Lancaster', h: 'The aqueduct that ran out the money.', sub: 'Lune Aqueduct' },
  { t: 'fact', big: '5 arches', txt: 'It carries the Lancaster Canal over the River Lune on five great stone arches.' },
  { t: 'fact', big: '1797', txt: 'It was designed by John Rennie and finished in 1797.' },
  { t: 'fact', big: 'Costly', txt: 'It cost so much that there was no money left for an aqueduct over the Ribble.' },
  { t: 'fact', big: 'Cut off', txt: 'So the canal was never joined to the rest of the network as planned.' },
  { t: 'fact', big: 'Walk it', txt: 'You can walk the towpath right across it.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "The aqueduct that ran out the money. 🌉\n\nJohn Rennie's Lune Aqueduct, finished in 1797, carries the Lancaster Canal over the River Lune on five great stone arches. It cost so much that there was no money left to cross the Ribble, so the canal was never joined to the rest of the network as planned.",
 "The aqueduct that ran out the money. 🌉 Lune Aqueduct, 1797. Watch to the end."],
// ---- Sat 19 ----
['hall', 'paper', '/places/bispham-hall/', 'her', 3, [
  { t: 'hook', kick: 'From the road', h: 'Two Tudor halls hiding in plain sight.', sub: 'Bispham and Worthington' },
  { t: 'fact', big: 'Bispham', txt: 'An Elizabethan stone hall of the late 1500s below Billinge Hill, one of the oldest houses in the borough.' },
  { t: 'fact', big: 'Worthington', txt: 'A black and white timber-framed hall of the 1500s north of Standish, home of the Worthington family.' },
  { t: 'cta', h: 'Both are private: view from the road.' }],
 "Two Tudor halls hiding in plain sight. 🏠\n\nBispham Hall in Billinge is an Elizabethan stone house of the late 1500s, below Billinge Hill: one of the oldest houses in the borough.\n\nWorthington Hall, north of Standish, is a black and white timber-framed house of the 1500s, the home of the Worthington family, who took their name from the place.\n\nBoth are private, so view them from the road.",
 "Two Tudor halls hiding in plain sight. 🏠 Bispham and Worthington. Have you driven past them?"],
['hall', 'ink', '/places/morleys-hall/', 'folk', 1, [
  { t: 'hook', kick: 'Astley', h: 'The priest arrested on Easter Sunday.', sub: "Morley's Hall" },
  { t: 'fact', big: 'Secret', txt: 'Ambrose Barlow, a Benedictine monk, lived at Morley\'s Hall and served Catholics in secret.' },
  { t: 'fact', big: '1641', txt: 'He was arrested here on Easter Sunday 1641 and executed at Lancaster for being a priest.' },
  { t: 'fact', big: '1970', txt: 'He was made a saint in 1970, one of the Forty Martyrs of England and Wales.' },
  { t: 'fact', big: 'The skull', txt: 'A skull at Wardley Hall in Worsley is said to be his.' },
  { t: 'fact', big: 'Legend', txt: 'Whenever anyone tried to remove or bury it, storms and bad luck are said to have followed.' },
  { t: 'cta', h: 'Private: view from public paths.' }],
 "The priest arrested on Easter Sunday. ✝️\n\nAmbrose Barlow, a Benedictine monk, lived at Morley's Hall in Astley and served Catholics in secret. He was arrested here on Easter Sunday 1641 and executed at Lancaster. He was made a saint in 1970.\n\nA skull at Wardley Hall in Worsley is said to be his, and legend says storms followed whenever anyone tried to bury it. (" + LEGEND + ")",
 "The priest arrested on Easter Sunday. ✝️ Morley's Hall, Astley, 1641. And the legend of the skull."],
['headgear', 'brick', '/places/rose-bridge-arch-sculpture/', 'hist', 0, [
  { t: 'hook', kick: 'Rose Bridge, Wigan', h: 'Once among the deepest mines in the world.', sub: 'Rose Bridge' },
  { t: 'fact', big: '1860s', txt: 'In the 1860s the shafts of Rose Bridge Colliery were among the deepest coal mines in the world.' },
  { t: 'fact', big: 'The arch', txt: 'An arch sculpture now stands near where the colliery was.' },
  { t: 'cta', h: 'Find it on the map.' }],
 "Once among the deepest mines in the world. ⛏️\n\nIn the 1860s the shafts of Rose Bridge Colliery in Wigan were among the deepest coal mines in the world. Today an arch sculpture stands near where the pit was, a few minutes from the Lock Flight.",
 "Once among the deepest mines in the world. ⛏️ Rose Bridge, Wigan, 1860s. Did your family work there?"],
['pins', 'brick', '/', 'walk', 3, [
  { t: 'hook', kick: 'Week two', h: 'How many have you been to?', sub: 'Count them.' },
  { t: 'list', h: 'In the borough', items: ['Haigh Hall', 'Haigh Windmill', 'Museum of Wigan Life', "St Wilfrid's, Standish", 'Chowbent Chapel', 'Leigh Spinners Mill', 'Damhouse'] },
  { t: 'list', h: 'Further afield', items: ['Pendle Hill', 'Sankey Viaduct', 'Anderton Boat Lift', 'Castlerigg', 'Rufford Old Hall', 'Rivington Pike'] },
  { t: 'fact', big: '13', txt: 'Drop your score out of 13 in the comments.' },
  { t: 'cta', h: 'Hundreds more on the map.' }],
 "How many have you been to? 🗺️\n\nThis week: Haigh Hall, Haigh Windmill, the Museum of Wigan Life, St Wilfrid's in Standish, Chowbent Chapel, Leigh Spinners Mill, Damhouse… and further afield Pendle Hill, Sankey Viaduct, the Anderton Boat Lift, Castlerigg, Rufford Old Hall and Rivington Pike.\n\nDrop your score out of 13 below 👇",
 "How many have you been to? 🗺️ 13 places from this week. Drop your score below 👇"],
];

let n = 0;
const POSTS = RAW.map(([art, theme, page, set, cta, slides, fb, ig], i) => {
  const [date, day] = DAYS[Math.floor(i / 4)], [time, kind] = SLOTS[i % 4];
  const id = 'p' + String(i + 1).padStart(2, '0');
  const link = SITE + page.replace(/(#.*)?$/, m => '?s=' + id + m);
  const act = CTA[cta];
  n++;
  return { id, date, day, time, kind, art, theme, page, slides, set, link,
    fb: fb + '\n\n' + act + '\n' + link + '\n\n' + TAGS[set],
    ig: ig + '\n\n' + act + '\n🔗 themagpyemap.co.uk (link in bio)\n\n' + TAGS[set] };
});
if (typeof module !== 'undefined') module.exports = { POSTS, TAGS };
