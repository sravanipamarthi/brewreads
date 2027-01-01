import {readFile} from 'node:fs/promises'
export const classics = [
  { id:'1342', title:'Pride and Prejudice', authors:['Jane Austen'], year:1813, genre:'Romance', description:'Wit, first impressions and the complicated business of falling in love.' },
  { id:'1260', title:'Jane Eyre', authors:['Charlotte Brontë'], year:1847, genre:'Gothic romance', description:'An independent young woman finds her own path through love and mystery.' },
  { id:'84', title:'Frankenstein', authors:['Mary Shelley'], year:1818, genre:'Gothic fiction', description:'A scientist confronts the consequences of his extraordinary creation.' },
  { id:'11', title:"Alice’s Adventures in Wonderland", authors:['Lewis Carroll'], year:1865, genre:'Fantasy', description:'A curious journey into a world where the ordinary rules no longer apply.' },
  { id:'158', title:'Emma', authors:['Jane Austen'], year:1815, genre:'Romance', description:'A confident young matchmaker discovers how much she has to learn about love.' },
  { id:'45', title:'Anne of Green Gables', authors:['L. M. Montgomery'], year:1908, genre:'Coming of age', description:'An imaginative orphan makes a home among the fields and gardens of Avonlea.' },
  { id:'514', title:'Little Women', authors:['Louisa May Alcott'], year:1868, genre:'Coming of age', description:'Four sisters grow into their own lives through family, ambition and affection.' },
  { id:'113', title:'The Secret Garden', authors:['Frances Hodgson Burnett'], year:1911, genre:'Coming of age', description:'A neglected garden becomes a place of friendship, discovery and renewal.' },
  { id:'1661', title:'The Adventures of Sherlock Holmes', authors:['Arthur Conan Doyle'], year:1892, genre:'Mystery', description:'Twelve classic mysteries solved by the detective and his friend Dr. Watson.' },
  { id:'120', title:'Treasure Island', authors:['Robert Louis Stevenson'], year:1883, genre:'Adventure', description:'A young sailor follows a mysterious treasure map into a world of pirates.' },
  { id:'55', title:'The Wonderful Wizard of Oz', authors:['L. Frank Baum'], year:1900, genre:'Fantasy', description:'Dorothy and her new friends follow a road through an extraordinary land.' },
  { id:'35', title:'The Time Machine', authors:['H. G. Wells'], year:1895, genre:'Science fiction', description:'A traveler journeys into the distant future and encounters a transformed world.' },
  { id:'2680', title:'Meditations', authors:['Marcus Aurelius'], year:180, genre:'Philosophy', description:'Personal reflections on patience, character and living well, in Meric Casaubon’s historic translation.' },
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
