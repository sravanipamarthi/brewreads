import {test} from 'node:test'
import assert from 'node:assert/strict'
import {libraryView} from '../src/lib/libraryView.js'
const books=[{title:'Jane Eyre',authors:['Charlotte Brontë'],progress:100,favorite:true,updatedAt:'2026-12-01'},{title:'Emma',authors:['Jane Austen'],progress:30,updatedAt:'2026-12-02'},{title:'Alice',authors:['Lewis Carroll'],progress:0,updatedAt:'2026-12-03'}]
test('library filters by author/title, favorite and completion without mutating source',()=>{
 assert.deepEqual(libraryView(books,{query:'austen'}).map(b=>b.title),['Emma'])
 assert.deepEqual(libraryView(books,{filter:'favorites'}).map(b=>b.title),['Jane Eyre'])
 assert.deepEqual(libraryView(books,{filter:'completed'}).map(b=>b.title),['Jane Eyre'])
 assert.deepEqual(libraryView(books,{filter:'in-progress'}).map(b=>b.title),['Emma'])
 assert.deepEqual(libraryView(books,{sort:'title'}).map(b=>b.title),['Alice','Emma','Jane Eyre'])
 assert.deepEqual(books.map(b=>b.title),['Jane Eyre','Emma','Alice'])
})
test('media state uses tracking status rather than book percentages',()=>{
 const media=[{title:'Series A',progress:100,status:'in-progress'},{title:'Series B',progress:0,status:'completed'}]
 assert.deepEqual(libraryView(media,{kind:'anime',filter:'completed'}).map(b=>b.title),['Series B'])
})
