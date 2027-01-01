import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {app} from '../index.js'
import User from '../models/User.js'
import Reading from '../models/Reading.js'
import {signSession} from '../lib/session.js'
import {preferences,journalInput,readingStats,editionInfo,bookmarkView} from '../lib/personal.js'
process.env.JWT_SECRET='test-only-brewreads-personalization-secret-123'
const account={_id:'64b123456789abcdef000001',name:'Reader',tokenVersion:0,readingPreferences:{goal:12,genres:[]},readingBookmarks:new Map()}
const token=signSession(account),other='64b123456789abcdef000002'
let server,base
before(async()=>{server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port+'/api/personal'})
after(async()=>{await new Promise(r=>server.close(r))})
async function request(path,{method='GET',body,auth=token}={}){
 const res=await fetch(base+path,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
 return {status:res.status,body:await res.json()}
}
const mockAccount=t=>t.mock.method(User,'findById',id=>({select:async()=>{assert.equal(id,account._id);return account}}))
test('goal and genre preferences are constrained to explicit allowed values',()=>{
 assert.deepEqual(preferences({goal:25,genres:['Fantasy','Romance','Fantasy']}),{goal:25,genres:['Fantasy','Romance']})
 for(const input of [{goal:0,genres:[]},{goal:'5',genres:[]},{goal:501,genres:[]},{goal:4,genres:['invalid']},{goal:4,genres:Array(6).fill('Fantasy')}])assert.equal(preferences(input),null)
})
test('journal accepts private notes and stars without changing unrelated fields',()=>{
 assert.deepEqual(journalInput({favorite:true}),{favorite:true})
 assert.deepEqual(journalInput({rating:5,journal:'  lovely  ',user:other}),{rating:5,journal:'lovely'})
 for(const input of [{rating:6},{rating:2.1},{favorite:1},{journal:'x'.repeat(2001)},{journal:{$set:'no'}},{}])assert.equal(journalInput(input),null)
})
test('reading goal counts unique completed books and not articles',()=>{
 assert.deepEqual(readingStats([{title:'Jane Eyre',authors:['Charlotte Brontë'],progress:100},{title:'JANE EYRE',authors:['Charlotte Brontë'],progress:20},{title:'Emma',authors:['Jane Austen'],progress:60},{title:'A planned novel',progress:0},{title:'An article',type:'article',progress:100}]),{saved:3,completed:1,inProgress:1})
})
test('bookmarks use real edition word bounds and reject changed edition versions',async()=>{
 assert.equal(await editionInfo('999'),null)
 const info=await editionInfo('1260')
 assert(info.wordCount>100000)
 assert.equal(bookmarkView({offset:5,editionVersion:'old'},info),null)
 assert.equal(bookmarkView({offset:info.wordCount,editionVersion:info.editionVersion},info),null)
 assert.equal(bookmarkView({offset:5,editionVersion:info.editionVersion},info).offset,5)
})
test('personal endpoints require authentication',async()=>{
 for(const [path,method,body] of [['/overview','GET'],['/preferences','PUT',{goal:9,genres:[]}],['/bookmarks/1260','GET'],['/bookmarks/1260','PUT',{offset:1}],['/journal/'+other,'PATCH',{favorite:true}]]){
   assert.equal((await request(path,{method,body,auth:null})).status,401)
 }
})
test('preferences and journal updates filter by actual account and not supplied identity',async t=>{
 mockAccount(t)
 t.mock.method(User,'findOneAndUpdate',async(filter,update)=>{
   assert.deepEqual(filter,{_id:account._id})
   assert.deepEqual(update,{$set:{readingPreferences:{goal:15,genres:['Romance']}}})
   return {...account,readingPreferences:update.$set.readingPreferences}
 })
 t.mock.method(Reading,'findOneAndUpdate',async(filter,update)=>{
   assert.deepEqual(filter,{_id:other,user:account._id})
   assert.deepEqual(update,{$set:{favorite:true}})
   return null
 })
 const p=await request('/preferences',{method:'PUT',body:{goal:15,genres:['Romance'],user:other}})
 assert.equal(p.status,200);assert.equal(p.body.preferences.goal,15)
 assert.equal((await request('/journal/'+other,{method:'PATCH',body:{favorite:true,user:other}})).status,404)
 assert.equal((await request('/journal/'+other,{method:'PATCH',body:{rating:8}})).status,400)
})
test('cloud bookmark save, retrieval, overview and deletion are account scoped',async t=>{
 mockAccount(t)
 t.mock.method(User,'findOneAndUpdate',async(filter,update)=>{
  assert.deepEqual(filter,{_id:account._id})
  assert.deepEqual(Object.keys(update.$set),['readingBookmarks.1260'])
  account.readingBookmarks.set('1260',update.$set['readingBookmarks.1260']);return account
 })
 t.mock.method(User,'updateOne',async(filter,update)=>{
   assert.deepEqual(filter,{_id:account._id});assert.deepEqual(update,{$unset:{'readingBookmarks.1260':1}});account.readingBookmarks.delete('1260')
 })
 t.mock.method(Reading,'find',filter=>{assert.deepEqual(filter,{user:account._id});return {select:fields=>{assert(!fields.includes('journal'));return {lean:async()=>[{title:'Jane Eyre',progress:100}]}}}})
 assert.equal((await request('/bookmarks/1260',{method:'PUT',body:{offset:10000000}})).status,400)
 assert.equal((await request('/bookmarks/999',{method:'PUT',body:{offset:1}})).status,404)
 const saved=await request('/bookmarks/1260',{method:'PUT',body:{offset:250,user:other}})
 assert.equal(saved.status,200);assert.equal(saved.body.bookmark.offset,250);assert.equal(saved.body.bookmark.editionVersion,undefined)
 assert.equal((await request('/bookmarks/1260')).body.bookmark.offset,250)
 const overview=await request('/overview');assert.equal(overview.status,200);assert.equal(overview.body.stats.completed,1);assert.equal(overview.body.bookmarks[0].id,'1260')
 assert.equal((await request('/bookmarks/1260',{method:'DELETE'})).status,200)
 assert.equal((await request('/bookmarks/1260')).body.bookmark,null)
})
