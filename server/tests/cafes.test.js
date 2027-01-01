import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import axios from 'axios'
import {app} from '../index.js'
import {validateCafeSearch,cafeResults} from '../routes/cafes.js'
let server,base
before(async()=>{
 server=app.listen(0,'127.0.0.1')
 await new Promise(resolve=>server.once('listening',resolve))
 base='http://127.0.0.1:'+server.address().port+'/api/cafes'
})
after(async()=>{delete process.env.GEOAPIFY_API_KEY;await new Promise(resolve=>server.close(resolve))})
async function request(path,body){
 const res=await fetch(base+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 return {status:res.status,body:await res.json()}
}
test('validates search areas and rounds coordinates',()=>{
 assert.deepEqual(validateCafeSearch({lat:41.7123,lon:-74.1234,radius:3000}),{lat:41.71,lon:-74.12,radius:3000})
 assert.deepEqual(validateCafeSearch({area:'  New Paltz,  NY ',radius:8000}),{area:'New Paltz, NY',radius:8000})
 for(const body of [null,{lat:91,lon:2,radius:3000},{area:{},radius:3000},{area:'Town',lat:5,radius:3000},{area:'Town',radius:100000},{lat:'5',lon:2,radius:3000}])assert.equal(validateCafeSearch(body),null)
})
const feature={properties:{name:'Test café',place_id:'mock-id',lat:41.71,lon:-74.12,formatted:'123 Test St',distance:100,categories:['internet_access.free'],secret:'not public'}}
test('normalizes only named places and removes duplicates and private provider fields',()=>{
 assert.deepEqual(cafeResults({features:[null,feature,feature,{properties:{name:'',lat:0,lon:0}}]}),[{id:'mock-id',name:'Test café',address:'123 Test St',lat:41.71,lon:-74.12,distance:100,wifi:'Free Wi-Fi listed'}])
})
test('status and fallback work without a provider key',async()=>{
 delete process.env.GEOAPIFY_API_KEY
 assert.deepEqual((await request('/status')).body,{enabled:false})
 assert.equal((await request('/nearby',{area:'Town',radius:3000})).status,503)
 assert.equal((await request('/nearby',{area:'Town',radius:123})).status,400)
})
test('live lookups use fixed provider URLs and coalesce nearby requests',async t=>{
 process.env.GEOAPIFY_API_KEY='test-only'
 let calls=0
 t.mock.method(axios,'get',async(url,options)=>{
   calls++
   assert.equal(url,'https://api.geoapify.com/v2/places')
   assert.equal(options.params.filter,'circle:-74.12,41.71,3000')
   assert.equal(options.params.categories,'catering.cafe')
   assert.equal(options.params.apiKey,'test-only')
   return {data:{features:[feature]}}
 })
 assert.deepEqual((await request('/status')).body,{enabled:true})
 const results=await Promise.all([request('/nearby',{lat:41.712,lon:-74.123,radius:3000}),request('/nearby',{lat:41.711,lon:-74.121,radius:3000})])
 assert.equal(calls,1)
 for(const result of results){assert.equal(result.status,200);assert.equal(result.body.cafes[0].name,'Test café')}
})
test('city lookup geocodes before places search and hides provider errors',async t=>{
 const calls=[]
 t.mock.method(axios,'get',async(url,options)=>{
   calls.push(url)
   if(url.endsWith('/v1/geocode/search'))return {data:{results:[{result_type:'city',lat:41.71,lon:-74.12,formatted:'Town, USA'}]}}
   if(options.params.filter.endsWith(',15000'))throw new Error('SECRET test-only')
   return {data:{features:[feature]}}
 })
 const res=await request('/nearby',{area:'Town, USA',radius:8000})
 assert.equal(res.status,200);assert.equal(res.body.label,'Town, USA')
 assert.equal(calls.length,2)
 const err=await request('/nearby',{area:'Town, USA',radius:15000})
 assert.equal(err.status,503);assert.ok(!JSON.stringify(err.body).includes('SECRET'))
})
