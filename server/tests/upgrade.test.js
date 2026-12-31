import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { matchesBook, dedupeBooks, searchCatalog } from '../lib/catalog.js'
import { validNewPassword, emailAddress } from '../lib/validation.js'
import { signSession, verifySession } from '../lib/session.js'
import { rateLimit } from '../middleware/rateLimit.js'
import User from '../models/User.js'
import Reading from '../models/Reading.js'
import { app } from '../index.js'

process.env.JWT_SECRET = 'local-testing-only-input-for-secret-123456789'
const id = '64b123456789abcdef000001'
const account = { _id: id, name: 'Reader', email: 'reader@example.com', password: bcrypt.hashSync('my long original password', 4), tokenVersion: 0 }
let server, base
before(async () => {
  server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  base = 'http://127.0.0.1:' + server.address().port
})
after(async () => { await new Promise(resolve => server.close(resolve)) })
const request = async (path, { method='GET', body, token, headers={} } = {}) => {
  const response = await fetch(base+path, { method, headers: { ...(body ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:'Bearer '+token} : {}), ...headers }, body: body ? JSON.stringify(body) : undefined })
  return { status: response.status, body: await response.json(), headers: response.headers }
}
const mockUser = t => {
  t.mock.method(User,'findById',()=>Object.assign(Promise.resolve(account), {select:()=>Promise.resolve(account)}))
}
test('title and author matching rejects wrong books and accepts subtitle and reversed names', () => {
  assert(matchesBook({ title:'Pride and Prejudice: An Edition',authors:['Austen, Jane'] }, 'Pride and Prejudice','Jane Austen'))
  assert(!matchesBook({ title:'Pride and Prejudice and Zombies',authors:['Jane Austen'] },'Pride and Prejudice','Jane Austen'))
  assert(!matchesBook({ title:'Pride and Prejudice',authors:['Someone Else'] },'Pride and Prejudice','Jane Austen'))
  assert.equal(dedupeBooks([{title:'Pride and Prejudice',authors:['Jane Austen']},{title:'Pride and Prejudice',authors:['Austen, Jane']}]).length,1)
})
test('catalog falls back to actual Open Library metadata when Google request fails',async () => {
  const calls=[]
  const http={get:async (url,options)=>{calls.push([url,options.params]);if(url.includes('googleapis'))throw new Error('quota');return {data:{docs:[{key:'/works/OL123W',title:'Emma',author_name:['Jane Austen'],cover_i:123},{key:'invalid',title:'Invalid',author_name:['Unknown']}]}}}}
  const books=await searchCatalog('Emma',{field:'title',author:'Jane Austen',http,googleKey:'mock'})
  assert.equal(books.length,1); assert.equal(books[0].infoLink,'https://openlibrary.org/works/OL123W')
  assert.equal(calls[1][1].title,'Emma')
})
test('password bounds, email normalization and signed session verification', () => {
  assert.equal(emailAddress(' Reader@Example.COM '),'reader@example.com')
  assert(!validNewPassword('short'))
  assert(!validNewPassword('é'.repeat(37)))
  assert(validNewPassword('a long passphrase'))
  assert.equal(verifySession(signSession(account)).id,id)
  assert.throws(()=>verifySession(jwt.sign({id},process.env.JWT_SECRET,{algorithm:'HS256'})))
  assert.throws(()=>verifySession(signSession(account)+'x'))
})
test('health is unavailable without a database; protected routes reject missing or malformed token', async () => {
  assert.equal((await request('/health')).status,503)
  assert.equal((await request('/api/books/search?q=Emma')).status,401)
  assert.equal((await request('/api/auth/me',{headers:{Authorization:'Basic '+signSession(account)}})).status,401)
})
test('session account verification and revoked-token rejection', async t => {
  mockUser(t)
  const token=signSession(account)
  const r=await request('/api/auth/me',{token})
  assert.equal(r.status,200);assert.equal(r.body.user.email,account.email);assert.equal(r.body.user.password,undefined)
  account.tokenVersion++
  try { assert.equal((await request('/api/auth/me',{token})).status,401) } finally {account.tokenVersion--}
})
test('signup rejects weak passwords before database access and login validates shape', async () => {
  assert.equal((await request('/api/auth/signup',{method:'POST',body:{name:'Reader',email:'reader@example.com',password:'weak'}})).status,400)
  assert.equal((await request('/api/auth/login',{method:'POST',body:{email:{$ne:null},password:'anything'}})).status,400)
})
test('search and recommendation validate query, mood and descriptions', async t => {
  mockUser(t)
  const token=signSession(account)
  assert.equal((await request('/api/books/search?q=Emma&field=invalid',{token})).status,400)
  assert.equal((await request('/api/books/recommend',{method:'POST',token,body:{mood:'invalid',description:'a good book please'}})).status,400)
})
test('shelf save and update reject malformed data and enforce ownership', async t => {
  mockUser(t)
  const token=signSession(account)
  assert.equal((await request('/api/books/save',{method:'POST',token,body:{title:'Invalid',mood:'cozy',authors:'Unknown'}})).status,400)
  assert.equal((await request('/api/books/progress/'+id,{method:'PATCH',token,body:{progress:'80'}})).status,400)
  t.mock.method(Reading,'findOneAndUpdate',async (filter,update)=>{assert.equal(filter.user,id);assert.equal(update.progress,80);return null})
  assert.equal((await request('/api/books/progress/'+id,{method:'PATCH',token,body:{progress:80}})).status,404)
})
test('rate limit returns 429 after bounded requests', () => {
  const middleware=rateLimit({limit:2})
  let next=0,status
  const response={set(){},status(code){status=code;return this},json(){}}
  for(let i=0;i<3;i++)middleware({ip:'test'},response,()=>next++)
  assert.equal(next,2);assert.equal(status,429)
})
test('CORS accepts production frontend but not unknown origins',async () => {
  assert.equal((await request('/',{headers:{Origin:'https://brewreads.vercel.app'}})).headers.get('access-control-allow-origin'),'https://brewreads.vercel.app')
  assert.equal((await request('/',{headers:{Origin:'https://example.invalid'}})).headers.get('access-control-allow-origin'),null)
})
