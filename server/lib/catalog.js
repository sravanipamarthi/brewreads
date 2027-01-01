import axios from 'axios'

const normalize = value => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const words = value => normalize(value).split(' ').filter(Boolean)
export const matchesBook = (book, title, author) => {
  const actual = normalize(book.title)
  const expected = normalize(title)
  const baseTitle = normalize(String(book.title || '').split(/[:–—]/)[0])
  if (!expected || !(actual === expected || baseTitle === expected)) return false
  const expectedAuthor = words(author).sort().join(' ')
  return Boolean(expectedAuthor && book.authors.some(name => words(name).sort().join(' ') === expectedAuthor))
}
export const dedupeBooks = books => {
  const seen = new Set()
  return books.filter(book => {
    const key = normalize(book.title) + '|' + words(book.authors[0]).sort().join(' ')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
const https = value => {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null } catch { return null }
}
const googleBook = item => {
  const info = item.volumeInfo || {}
  if (!info.title || !info.authors?.length || !item.id) return null
  return {
    googleId: item.id, title: info.title, authors: info.authors,
    description: (info.description || '').slice(0, 600),
    thumbnail: https(info.imageLinks?.thumbnail?.replace(/^http:/, 'https:')),
    previewLink: item.accessInfo?.viewability !== 'NO_PAGES' ? https(info.previewLink) : null,
    infoLink: 'https://books.google.com/books?id=' + encodeURIComponent(item.id),
    year:parseInt(info.publishedDate)||null, languages:info.language?[info.language]:[], categories: info.categories || [], type: 'book', source: 'Google Books'
  }
}
const openBook = item => {
  if (!item.title || !item.author_name?.length || !/^\/works\/OL\d+W$/.test(item.key || '')) return null
  return {
    title: item.title, authors: item.author_name, description: '',
    thumbnail: Number.isInteger(item.cover_i) && item.cover_i > 0 ? 'https://covers.openlibrary.org/b/id/' + item.cover_i + '-M.jpg?default=false' : null,
    previewLink: null, infoLink: 'https://openlibrary.org' + item.key,
    year:item.first_publish_year||null,languages:item.language||[],categories:(item.subject||[]).slice(0,5), type: 'book', source: 'Open Library'
  }
}
const cache = new Map()
let nextOpenRequest = 0
// Space out upstream requests; the public service is not a bulk data source.
async function openSearch(params, http) {
  const now = Date.now()
  const available = Math.max(now, nextOpenRequest)
  if (available - now > 4000) throw new Error('Catalog busy')
  nextOpenRequest = available + 1100
  if (available > now) await new Promise(resolve => setTimeout(resolve, available - now))
  const { data } = await http.get('https://openlibrary.org/search.json', {
    params: { ...params, limit: 24, fields: 'key,title,author_name,cover_i,first_publish_year,language,subject' },
    timeout: 4500, headers: { 'User-Agent': 'BrewReads/1.0 (https://brewreads.vercel.app)' }
  })
  return (data.docs || []).map(openBook).filter(Boolean)
}
export async function searchCatalog(query, { field = 'all', author, year='', language='', page=1, preferOpen=false, http = axios, googleKey = process.env.GOOGLE_BOOKS_API_KEY } = {}) {
  const key = JSON.stringify([query, field, author, year, language, page, preferOpen, Boolean(googleKey)])
  if (http === axios && cache.has(key) && cache.get(key).expires > Date.now()) return cache.get(key).books
  let books = []
  let googleSucceeded = false
  if (googleKey && !preferOpen && !year && !language && page===1) {
    try {
      const prefix = { title: 'intitle:', author: 'inauthor:', genre: 'subject:', isbn:'isbn:', all: '' }[field]
      const clean = s => String(s).replace(/["\\]/g, '')
      const q = field === 'all' ? clean(query) : prefix + '"' + clean(query) + '"'
      const { data } = await http.get('https://www.googleapis.com/books/v1/volumes', {
        params: { q: q + (author ? ' inauthor:"' + clean(author) + '"' : ''), key: googleKey, maxResults: 12, printType: 'books', langRestrict: 'en' },
        timeout: 4500
      })
      books = (data.items || []).map(googleBook).filter(Boolean)
      googleSucceeded = true
    } catch { /* Use a second catalog if the Google API is unavailable. */ }
  }
  if (!books.length || (author && !books.some(book => matchesBook(book, query, author)))) {
    const params = field === 'title' ? { title: query } : field === 'author' ? { author: query } : field === 'genre' ? { subject: query } : field === 'isbn' ? { isbn: query } : { q: query }
    if (author) params.author = author
    params.page=page
    if(year||language)params.q=[params.q||'',year?'first_publish_year:'+year:'',language?'language:'+language:''].filter(Boolean).join(' ')
    try { books = dedupeBooks([...books, ...await openSearch(params, http)]) }
    catch (error) { if (!googleSucceeded) throw error }
  }
  books = dedupeBooks(books)
  if (http === axios && books.length) {
    if (cache.size >= 150) cache.delete(cache.keys().next().value)
    cache.set(key, { books, expires: Date.now() + 300000 })
  }
  return books
}
