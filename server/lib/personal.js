import {createHash} from 'node:crypto'
import {classics,readClassic} from './classics.js'

export const genres=['Romance','Fantasy','Mystery','Historical fiction','Science fiction','Adventure','Literary fiction','Nonfiction','Poetry','Horror']
export function preferences(body){
 if(!body||!Number.isInteger(body.goal)||body.goal<1||body.goal>500||!Array.isArray(body.genres)||body.genres.length>5||body.genres.some(g=>!genres.includes(g)))return null
 return {goal:body.goal,genres:[...new Set(body.genres)]}
}
export function journalInput(body){
 if(!body||typeof body!=='object'||Array.isArray(body))return null
 const value={}
 if('favorite' in body){if(typeof body.favorite!=='boolean')return null;value.favorite=body.favorite}
 if('rating' in body){if(!Number.isInteger(body.rating)||body.rating<0||body.rating>5)return null;value.rating=body.rating}
 if('journal' in body){if(typeof body.journal!=='string'||body.journal.length>2000)return null;value.journal=body.journal.trim()}
 return Object.keys(value).length?value:null
}
const keyPart=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim():''
export function readingStats(items){
 const unique=new Map()
 for(const item of items){
   if(item.type==='article'||!item.title)continue
   const key=keyPart(item.title)+'|'+(Array.isArray(item.authors)?item.authors.map(keyPart).sort().join('|'):'')
   unique.set(key,Math.max(unique.get(key)||0,Math.max(0,Math.min(100,Number(item.progress)||0))))
 }
 const progress=[...unique.values()]
 return {saved:progress.length,completed:progress.filter(n=>n===100).length,inProgress:progress.filter(n=>n>0&&n<100).length}
}
const editions=new Map()
export async function editionInfo(id){
 if(!classics.some(x=>x.id===id))return null
 if(!editions.has(id)){
   const {text}=await readClassic(id)
   editions.set(id,{wordCount:(text.replace(/\r/g,'').match(/\S+/g)||[]).length,editionVersion:createHash('sha256').update(text).digest('hex')})
 }
 return editions.get(id)
}
export function bookmarkView(bookmark,info){
 if(!bookmark||bookmark.editionVersion!==info.editionVersion||!Number.isSafeInteger(bookmark.offset)||bookmark.offset<0||bookmark.offset>=info.wordCount)return null
 return {offset:bookmark.offset,updatedAt:bookmark.updatedAt,percent:Math.floor(bookmark.offset/info.wordCount*100)}
}
