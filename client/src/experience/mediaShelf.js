// Curated, static discovery metadata. No full chapters or video files are bundled.
// IDs and cover URLs identify the corresponding MyAnimeList entries.
const anime=[
 [52991,"Frieren: Beyond Journey's End","1015/138006.webp",['Fantasy','Adventure','Drama'],'An elven mage journeys through a world changed by the passage of time.'],
 [33352,'Violet Evergarden','1795/95088.jpg',['Drama','Fantasy'],'A former soldier learns to understand emotions through writing letters.'],
 [20583,'Haikyu!!','7/76014.jpg',['Sports','Comedy'],'A determined young volleyball player finds his place on a team.'],
 [4081,"Natsume's Book of Friends","1681/108439.jpg",['Supernatural','Slice of life'],'A boy who sees spirits inherits a book that connects him to their world.','https://www.crunchyroll.com/series/GRE5XQJV6/natsumes-book-of-friends'],
 [50265,'SPY x FAMILY','1441/122795.webp',['Action','Comedy'],'An unusual family hides three very different secrets.'],
 [28851,'A Silent Voice','1122/96435.jpg',['Drama'],'A young man faces the consequences of his past and seeks reconciliation.','https://www.crunchyroll.com/watch/GMEE00111886ITIT/a-silent-voice']
]
const manhwa=[
 [121496,'Solo Leveling','3/222295.jpg',['Action','Fantasy'],'A struggling hunter gains an unusual opportunity to grow stronger.','https://tapas.io/series/solo-leveling-comic/info'],
 [122663,'Tower of God','2/223694.jpg',['Fantasy','Adventure'],'A mysterious tower draws climbers into trials and alliances.','https://www.webtoons.com/en/fantasy/tower-of-god/list?title_no=95'],
 [120318,'Witch of Mine','3/228265.jpg',['Fantasy','Romance'],'Love and loss unfold across the lives of witches.','https://www.tappytoon.com/en/book/thiswitch'],
 [29983,'Noblesse','2/266261.jpg',['Action','Supernatural'],'A powerful being awakens after centuries and navigates modern life.'],
 [145539,'Seasons of Blossom','3/257932.jpg',['Romance','Drama'],'Young people experience friendship, love and growing up through changing seasons.'],
 [118646,"Why Raeliana Ended Up at the Duke's Mansion","1/275996.jpg",['Romance','Fantasy'],'A woman wakes inside a novel and tries to change her fate.'],
 [147062,'See You in My 19th Life','3/264868.jpg',['Romance','Fantasy'],'A woman remembers her past lives and searches for someone she once loved.'],
 [125036,'The Horizon','1/229331.jpg',['Drama'],'Two children travel through a world devastated by war.']
]
const make=(kind,rows)=>rows.map(([externalId,title,cover,genres,description,official])=>({kind,externalId,title,image:'https://cdn.myanimelist.net/images/'+(kind==='anime'?'anime':'manga')+'/'+cover,genres,description,url:'https://myanimelist.net/'+(kind==='anime'?'anime':'manga')+'/'+externalId,official:official||null,total:null}))
const shelves={anime:make('anime',anime),manhwa:make('manhwa',manhwa)}
export function starterMedia(kind){return Object.hasOwn(shelves,kind)?shelves[kind]:[]}
