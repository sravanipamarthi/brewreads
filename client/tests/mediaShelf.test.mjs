import test from 'node:test'
import assert from 'node:assert/strict'
import {starterMedia} from '../src/experience/mediaShelf.js'
import {authReturnPath} from '../src/lib/returnPath.js'
test('curated shelves have distinct valid tracking entries and external catalog URLs',()=>{
 for(const kind of ['anime','manhwa']){
  const shelf=starterMedia(kind)
  assert.ok(shelf.length>=6)
  assert.equal(new Set(shelf.map(b=>b.externalId)).size,shelf.length)
  for(const b of shelf){
   assert.equal(b.kind,kind);assert.ok(Number.isSafeInteger(b.externalId)&&b.externalId>0)
   assert.equal(b.url,'https://myanimelist.net/'+(kind==='anime'?'anime':'manga')+'/'+b.externalId)
   assert.equal(new URL(b.image).hostname,'cdn.myanimelist.net')
   assert.ok(b.genres.length&&b.description&&b.title&&b.total===null)
   if(b.official)assert.equal(new URL(b.official).protocol,'https:')
  }
 }
 assert.deepEqual(starterMedia('__proto__'),[])
})
test('sign-in returns only to supported internal discovery pages',()=>{
 for(const path of ['discover','anime','manhwa'])assert.equal(authReturnPath('?next='+path),'/'+path)
 for(const q of ['','?next=//evil.example','?next=https://evil.example','?next=__proto__','?next=/anime'])assert.equal(authReturnPath(q),'/')
})
