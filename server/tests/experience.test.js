import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classics,parseText,readClassic} from '../lib/classics.js'
import {mediaQuery} from '../routes/experience.js'
import {searchCatalog} from '../lib/catalog.js'
test('verified books catalog and reader reject arbitrary IDs',async()=>{
 assert.equal(classics.length,13)
 assert.equal(await readClassic('999999'),null)
 assert.equal(await readClassic('../secret'),null)
})
test('reader preserves complete edition and refuses truncated text',()=>{
 const raw='License notice\n*** START OF THE PROJECT GUTENBERG EBOOK SAMPLE ***\n'+'Full public domain sample. '.repeat(500)+'\n*** END OF THE PROJECT GUTENBERG EBOOK SAMPLE ***\nLicense'
 const parsed=parseText(raw)
 assert(parsed.text.startsWith('Full public domain sample.'))
 assert(parsed.notice.includes('License notice'))
 assert(parsed.license.endsWith('License'))
 assert.throws(()=>parseText(raw.split('*** END')[0]))
})
test('media parameters use family-safe filters and reject arbitrary kinds, query objects and invalid genres',()=>{
 assert.equal(mediaQuery('manhwa',{q:'romance',genre:'22',page:'2'}).type,'manhwa')
 assert.equal(mediaQuery('anime',{}).sfw,true)
 assert.equal(mediaQuery('other',{}),null)
 assert.equal(mediaQuery('anime',{genre:'999'}),null)
 assert.equal(mediaQuery('anime',{q:{bad:1}}),null)
 assert.equal(mediaQuery('anime',{page:'0'}),null)
})
test('book filters support ISBN, language, year and pagination using a consistent catalog',async()=>{
 const http={get:async(url,{params})=>{assert(url.includes('openlibrary'));assert.equal(params.isbn,'1234567890');assert.equal(params.page,2);assert(params.q.includes('language:eng'));assert(params.q.includes('first_publish_year:2000'));return {data:{docs:[]}}}}
 await searchCatalog('1234567890',{field:'isbn',year:'2000',language:'eng',page:2,preferOpen:true,http,googleKey:'mock'})
})

test('all thirteen bundled source editions contain full book text and license',async()=>{for(const book of classics){const edition=await readClassic(book.id);assert(edition.text.length>100000);assert(edition.notice.includes('Project Gutenberg'));assert(edition.license.includes('Project Gutenberg'));}})
