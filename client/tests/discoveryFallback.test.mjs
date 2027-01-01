import test from 'node:test'
import assert from 'node:assert/strict'
import {freeCollection} from '../src/experience/freeCollection.js'
import {classics} from '../../server/lib/classics.js'
import {profiles,matchingClassics,suggestedMood} from '../src/experience/moodProfiles.js'
import {suggestedMood as serverMood} from '../../server/lib/moodDiscovery.js'
test('instant free collection mirrors every server edition with no remote dependency',()=>{
 assert.deepEqual(freeCollection,classics)
 for(const mood of Object.keys(profiles))assert.ok(matchingClassics(freeCollection,mood).length)
})
test('guest description routing follows the same conservative server rules',()=>{
 for(const input of ['romance','a fantasy quest','detective mystery','comforting story','not romance','fantasy and romance','anything please']){
   assert.equal(suggestedMood(input),serverMood(input))
 }
 assert.equal(suggestedMood('a slow-burn romance'),'romantic')
 assert.equal(suggestedMood('not romance'),null)
 assert.equal(suggestedMood('fantasy and romance'),null)
})
