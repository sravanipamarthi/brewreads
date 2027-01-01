// Reading atmospheres are choices, never diagnoses.
export const profiles = {
 cozy:{title:'A quiet escape',detail:'Warm, intimate stories',room:'Window seat',playlist:1,classic:['1342','11']},
 romantic:{title:'A little romance',detail:'Love and longing',room:'Candlelit table',playlist:3,classic:['1342','1260']},
 adventurous:{title:'Beyond the familiar',detail:'Adventure and fantasy',room:'Faraway worlds',playlist:4,classic:['11','84']},
 curious:{title:'Something to think about',detail:'Mystery and discovery',room:'The book-lined corner',playlist:2,classic:['84','11']},
 calm:{title:'Slow down',detail:'Gentle, reflective reads',room:'Rainy window',playlist:0,classic:['1342']},
 focused:{title:'Find your focus',detail:'Ideas and learning',room:'Quiet study',playlist:2,classic:[]},
 melancholy:{title:'In my feelings',detail:'Bittersweet, thoughtful stories',room:'Late afternoon',playlist:0,classic:['1260','84']},
 happy:{title:'Lift my spirits',detail:'Wit and wonder',room:'Sunny table',playlist:1,classic:['11','1342']},
 stressed:{title:'Leave the day behind',detail:'Comfort and an easy escape',room:'A moment of quiet',playlist:5,classic:[]}
}
export function moodProfile(id){return Object.hasOwn(profiles,id)?profiles[id]:null}
export function matchingClassics(books,id){return (moodProfile(id)?.classic||[]).map(key=>books.find(b=>b.id===key)).filter(Boolean)}
