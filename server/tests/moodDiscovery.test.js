import test from 'node:test'
import assert from 'node:assert/strict'
import axios from 'axios'
import {readingPreference,resolveMood,suggestedMood,moodGenres} from '../lib/moodDiscovery.js'
import {moods} from '../lib/validation.js'
import {recommendBooks} from '../controllers/bookController.js'
test('all explicit moods accept optional descriptions, auto needs words',()=>{
 for(const mood of moods){assert.deepEqual(readingPreference({mood}),{mood,description:''});assert.ok(moodGenres[mood])}
 assert.equal(readingPreference({mood:'auto',description:'  '}),null)
 assert.equal(readingPreference({mood:'__proto__',description:'hello'}),null)
 assert.equal(readingPreference({mood:'cozy',description:{text:'bad'}}),null)
 assert.equal(readingPreference({mood:'cozy',description:'x'.repeat(1001)}),null)
 assert.deepEqual(readingPreference({mood:'auto',description:'  fantasy  '}),{mood:'auto',description:'fantasy'})
})
test('explicit mood is preserved and ambiguous or negative requests do not force a fallback mood',()=>{
 assert.equal(resolveMood({mood:'romantic',description:'fantasy'},'adventurous'),'romantic')
 assert.equal(resolveMood({mood:'auto',description:'a fantasy novel'},'__proto__'),'adventurous')
 assert.equal(resolveMood({mood:'auto',description:'surprise me'},'cozy'),'cozy')
 assert.equal(suggestedMood('fantasy and romance'),null)
 assert.equal(suggestedMood('no romance'),null)
 assert.equal(suggestedMood('no romance, a mystery please'),'curious')
 assert.equal(suggestedMood('something different'),null)
})
test('no-AI fallback uses real catalog results, returns a resolved mood, and never echoes private prose',async t=>{
 const old=process.env.GROQ_API_KEY,google=process.env.GOOGLE_BOOKS_API_KEY
 delete process.env.GROQ_API_KEY;delete process.env.GOOGLE_BOOKS_API_KEY
 t.after(()=>{if(old!==undefined)process.env.GROQ_API_KEY=old;if(google!==undefined)process.env.GOOGLE_BOOKS_API_KEY=google})
 t.mock.method(axios,'get',async(url,config)=>{assert.equal(url,'https://openlibrary.org/search.json');assert.equal(config.params.subject,'fantasy');return {data:{docs:[{key:'/works/OL123W',title:'A test catalog title',author_name:['Test Author']}]}}})
 let result,status=200
 const res={status(code){status=code;return this},json(data){result=data;return this}}
 await recommendBooks({body:{mood:'auto',description:'fantasy after a difficult day'}},res)
 assert.equal(status,200);assert.equal(result.mood,'adventurous');assert.equal(result.recommendationMode,'catalog');assert.equal(result.books[0].source,'Open Library');assert.equal('description' in result,false)
 await recommendBooks({body:{mood:'auto',description:'something different'}},res)
 assert.equal(result.mood,null);assert.deepEqual(result.books,[])
})
