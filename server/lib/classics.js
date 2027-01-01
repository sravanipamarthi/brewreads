import {readFile} from 'node:fs/promises'
export const classics = [
  { id:'1342', title:'Pride and Prejudice', authors:['Jane Austen'], year:1813, genre:'Romance', description:'Wit, first impressions and the complicated business of falling in love.' },
  { id:'1260', title:'Jane Eyre', authors:['Charlotte Brontë'], year:1847, genre:'Gothic romance', description:'An independent young woman finds her own path through love and mystery.' },
  { id:'84', title:'Frankenstein', authors:['Mary Shelley'], year:1818, genre:'Gothic fiction', description:'A scientist confronts the consequences of his extraordinary creation.' },
  { id:'11', title:"Alice’s Adventures in Wonderland", authors:['Lewis Carroll'], year:1865, genre:'Fantasy', description:'A curious journey into a world where the ordinary rules no longer apply.' },
].map(b => ({...b,googleId:'pg:'+b.id,thumbnail:null,infoLink:'https://www.gutenberg.org/ebooks/'+b.id,source:'Project Gutenberg',type:'book'}))
const texts=new Map(), pending=new Map()
export function parseText(raw) {
  if(typeof raw!=='string'||raw.length>2500000)throw Error('Invalid text')
  const start=/^\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK .*\*\*\*\s*$/im.exec(raw)
  const end=/^\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK .*\*\*\*\s*$/im.exec(raw)
  if(!start||!end||end.index<=start.index)throw Error('Missing complete edition')
  const body=raw.slice(start.index+start[0].length,end.index).trim()
  if(body.length<10000)throw Error('Incomplete edition')
  return {text:body,notice:raw.slice(0,start.index).trim(),license:raw.slice(end.index).trim()}
}
export async function readClassic(id){
  if(!classics.some(b=>b.id===id))return null
  if(texts.has(id))return texts.get(id)
  if(pending.has(id))return pending.get(id)
  const work=(async()=>{
    const raw=await readFile(new URL('../editions/'+id+'.txt',import.meta.url),'utf8')
    const edition=parseText(raw)
    texts.set(id,edition)
    return edition
  })()
  pending.set(id,work)
  try{return await work}finally{pending.delete(id)}
}
