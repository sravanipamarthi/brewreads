// Reading atmospheres are choices, never diagnoses.
export const profiles = {
 cozy:{title:'A quiet escape',detail:'Warm, intimate stories',room:'Window seat',playlist:1,classic:['45','113','514']},
 romantic:{title:'A little romance',detail:'Love and longing',room:'Candlelit table',playlist:3,classic:['1342','158','1260']},
 adventurous:{title:'Beyond the familiar',detail:'Adventure and fantasy',room:'Faraway worlds',playlist:4,classic:['120','55','35']},
 curious:{title:'Something to think about',detail:'Mystery and discovery',room:'The book-lined corner',playlist:2,classic:['1661','84','11']},
 calm:{title:'Slow down',detail:'Gentle, reflective reads',room:'Rainy window',playlist:0,classic:['113','2680']},
 focused:{title:'Find your focus',detail:'Ideas and learning',room:'Quiet study',playlist:2,classic:['2680']},
 melancholy:{title:'In my feelings',detail:'Bittersweet, thoughtful stories',room:'Late afternoon',playlist:0,classic:['1260','514','84']},
 happy:{title:'Lift my spirits',detail:'Wit and wonder',room:'Sunny table',playlist:1,classic:['11','55','158']},
 stressed:{title:'Leave the day behind',detail:'Comfort and an easy escape',room:'A moment of quiet',playlist:5,classic:['45','113']}
}
export function moodProfile(id){return Object.hasOwn(profiles,id)?profiles[id]:null}
export function matchingClassics(books,id){return (moodProfile(id)?.classic||[]).map(key=>books.find(b=>b.id===key)).filter(Boolean)}

const signals=[
 ['romantic',/\b(romance|romantic|slow[- ]burn|love story|enemies to lovers)\b/i],
 ['adventurous',/\b(fantasy|adventure|quest|magic|dragons|worldbuilding)\b/i],
 ['curious',/\b(mystery|mysteries|detective|whodunit|science|puzzle)\b/i],
 ['happy',/\b(funny|comedy|humou?r|cheerful|lighthearted|laugh)\b/i],
 ['focused',/\b(productivity|learning|nonfiction|non-fiction|self-help|personal growth)\b/i],
 ['melancholy',/\b(bittersweet|sad story|tragic|heartbreak|tearjerker|emotional story)\b/i],
 ['calm',/\b(calm|peaceful|quiet|reflective|gentle|slow paced)\b/i],
 ['stressed',/\b(overwhelmed|decompress|unwind|stressful|comforting)\b/i],
 ['cozy',/\b(cozy|cosy|comfort|warm|wholesome|feel.good)\b/i]
]
export function suggestedMood(text){
  // Avoid matching terms in plainly negative requests. Ambiguous prose stays unclassified.
  const cleaned=text.replace(/\b(?:no|not|never|without|avoid|don't want|do not want)\b[^,.!?;]*/gi,'')
  const matches=signals.filter(([,pattern])=>pattern.test(cleaned))
  return matches.length===1?matches[0][0]:null
}
