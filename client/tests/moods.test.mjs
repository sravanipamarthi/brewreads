import test from 'node:test'
import assert from 'node:assert/strict'
import {classics} from '../../server/lib/classics.js'
import {profiles,moodProfile,matchingClassics} from '../src/experience/moodProfiles.js'
test('each reading atmosphere has an existing listening preset and only bundled editions',()=>{
 const editions=classics
 assert.equal(Object.keys(profiles).length,9)
 for(const [id,p] of Object.entries(profiles)){
  assert.equal(moodProfile(id),p);assert.ok(Number.isInteger(p.playlist)&&p.playlist>=0&&p.playlist<6)
  assert.deepEqual(matchingClassics(editions,id).map(b=>b.id),p.classic)
 }
 assert.equal(moodProfile('__proto__'),null)
 assert.deepEqual(matchingClassics(editions,'focused').map(b=>b.id),['2680'])
 assert.deepEqual(matchingClassics([], 'cozy'),[])
})
