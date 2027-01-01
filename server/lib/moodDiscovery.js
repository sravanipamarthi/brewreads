import {moods,isText} from './validation.js'
export const moodGenres = {happy:'humor',melancholy:'literary fiction',cozy:'cozy mystery',curious:'mystery',adventurous:'fantasy',calm:'nature',romantic:'romance',focused:'personal growth',stressed:'comfort reading'}
export function readingPreference(body){
  const {mood,description=''}=body||{}
  if((!moods.has(mood)&&mood!=='auto')||typeof description!=='string'||description.length>1000)return null
  const text=description.trim()
  if(mood==='auto'&&!isText(text,3,1000))return null
  return {mood,description:text}
}
// A conservative fallback for reading requests, not an assessment of the reader.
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
export function resolveMood(preference,aiMood){
  return preference.mood!=='auto'?preference.mood:moods.has(aiMood)?aiMood:suggestedMood(preference.description)
}
