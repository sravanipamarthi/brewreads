import test from 'node:test'
import assert from 'node:assert/strict'
import {readClassic,classics} from '../../server/lib/classics.js'
import {paginate,pageForOffset,legacyOffset} from '../src/experience/pagination.js'

const words = s => s.match(/\S+/g)||[]
const content = pages => pages.flatMap(p=>p.lines.flatMap(l=>words(l.text)))
const measure = s => [...s].length*9

test('all thirteen complete books survive desktop, small mobile and large-font pagination without losing words', async ()=>{
 for(const {id} of classics){
   const {text}=await readClassic(id)
   for(const [width,height,line] of [[480,510,28.5],[235,380,33],[180,110,33]]){
     const pages=paginate(text,width,height,line,measure)
     assert.deepEqual(content(pages),words(text))
     assert.equal(pages.at(-1).end,words(text).length)
     for(let i=0;i<pages.length;i++){
       const p=pages[i]
       assert.ok(p.lines.length<=Math.floor(height/line))
       assert.ok(p.end>p.start)
       assert.equal(p.start,i?pages[i-1].end:0)
       for(const l of p.lines)assert.ok(measure(l.text)*l.scale<=width)
     }
   }
 }
})
test('offset bookmarks survive a changed page size and old page bookmarks migrate',()=>{
 const text='one two three four five six seven eight nine ten '.repeat(60)+'\n\n'+ 'hello world '.repeat(100)
 const a=paginate(text,150,100,20,measure),b=paginate(text,300,300,20,measure)
 const offset=a[5].start
 const target=b[pageForOffset(b,offset)]
 assert.ok(target.start<=offset&&target.end>offset)
 assert.equal(legacyOffset(text,0),0)
 assert.equal(legacyOffset(text,1),150)
})
