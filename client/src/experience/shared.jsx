import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {FiArrowRight,FiBookOpen} from 'react-icons/fi'
import {api} from '../lib/api'
import {getCatalog} from '../lib/catalogCache'
export const message=e=>e.response?.data?.message||'Something went wrong. Please try again.'
export const getStored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
export const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{/* private browsing */}}
export const https=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch{return null}}
const themes=['#623e34','#54634b','#854b36','#56606a']
export const author=b=>(b.authors||[]).join(', ')
export const moods=[['cozy','A quiet escape','Gentle, intimate stories'],['romantic','A little romance','Love and longing'],['adventurous','Beyond the familiar','Adventure and fantasy'],['curious','Something to think about','Ideas and mysteries'],['calm','Slow down','Reflective and comforting'],['focused','Find your focus','Learning and personal growth'],['melancholy','In my feelings','Emotional, thoughtful stories'],['happy','Lift my spirits','Warmth and humor']]
export function Notice({children}){return children?<p className="notice" role="status">{children}</p>:null}
export function Heading({eyebrow,title,children}){return <div className="section-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children&&<p className="muted">{children}</p>}</div>}
export function Cover({book,index=0}){const [broken,setBroken]=useState(false);return <div className="cover" style={{background:themes[index%themes.length]}}>{!broken&&https(book.thumbnail||book.image)?<img src={https(book.thumbnail||book.image)} alt="" loading="lazy" onError={()=>setBroken(true)}/>:<div className="cover-type"><FiBookOpen/><span>{book.title}</span><small>{author(book)}</small></div>}</div>}
export function useClassics(){const [books,setBooks]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);useEffect(()=>{let active=true;getCatalog('/experience/classics').then(({data})=>{if(active)setBooks(data.books)}).catch(e=>{if(active)setError(message(e))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);return {books,error,loading}}
export function ClassicCard({book,index}){return <article className="title-card"><Link to={'/read/'+book.id}><Cover book={book} index={index}/><span className="card-meta">{book.genre} · {book.year}</span><h3>{book.title}</h3><p>{author(book)}</p><span className="read-link">Read free <FiArrowRight/></span></Link></article>}
export const saveBook=book=>api.post('/books/save',{...book,mood:'cozy',authors:book.authors||[],type:'book'})
export const matchClassic=(book,books)=>books.find(c=>book.googleId===c.googleId||((book.title||'').toLowerCase().replace(/[’']/g,'').split(':')[0]===c.title.toLowerCase().replace(/[’']/g,'')&&c.authors.some(a=>book.authors?.some(b=>a.toLowerCase().split(' ').sort().join(' ')===b.toLowerCase().replace(',','').split(' ').sort().join(' ')))))

export function SkeletonGrid({kind='books',count=4,label='Loading…'}){return <div className={'skeleton-grid '+kind} role="status" aria-label={label}>{Array.from({length:count},(_,i)=><div className="skeleton-card" key={i} aria-hidden="true"><div className="skeleton-cover"/><div className="skeleton-lines"><span/><span/></div></div>)}<span className="sr-only">{label}</span></div>}
