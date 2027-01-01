import test from 'node:test'
import assert from 'node:assert/strict'
import {createCatalogCache} from '../src/lib/cacheCore.js'
import {paginate,paginateAsync} from '../src/experience/pagination.js'
test('catalog cache shares pending reads, respects scope, expiry and eviction', async()=>{
 let calls=0,clock=0
 const get=createCatalogCache(async()=>++calls,{now:()=>clock,max:2})
 assert.deepEqual(await Promise.all([get('/x',{params:{a:1,b:2},ttl:10}),get('/x',{params:{b:2,a:1},ttl:10})]),[1,1])
 assert.equal(await get('/x',{params:{a:1,b:2},scope:'other'}),2)
 clock=11
 assert.equal(await get('/x',{params:{a:1,b:2}}),3)
 assert.equal(await get('/y'),4)
 assert.equal(await get('/x',{params:{a:1,b:2},scope:'other'}),5)
})
test('errors are not cached',async()=>{
 let calls=0
 const get=createCatalogCache(async()=>{if(++calls===1)throw Error('temporary');return 'ok'})
 await assert.rejects(get('/x'))
 assert.equal(await get('/x'),'ok')
})
test('async pagination matches original algorithm and supports cancellation',async()=>{
 const text=('one two three four five six seven eight nine ten '.repeat(100)+'\n\n').repeat(10)
 const args=[text,150,100,20,s=>s.length*9]
 assert.deepEqual(await paginateAsync(...args),paginate(...args))
 assert.equal(await paginateAsync(...args,()=>true),null)
})
