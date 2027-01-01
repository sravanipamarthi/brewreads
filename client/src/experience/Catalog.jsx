import {useEffect,useRef,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {FiArrowRight,FiBookmark,FiSearch,FiCheck} from 'react-icons/fi'
import {useAuth} from '../context/AuthContext'
import {Atmosphere,MoodChoices,useMood} from './Mood'
import {matchingClassics,moodProfile,suggestedMood} from './moodProfiles'
import {api} from '../lib/api'
import {getCatalog} from '../lib/catalogCache'
import {message,https,author,Notice,Heading,Cover,useClassics,ClassicCard,saveBook,matchClassic,SkeletonGrid} from './shared'
function BookCard({book,index,save,classic}){const [busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState('');return <article className="catalog-card"><Cover book={book} index={index}/><div><p className="card-meta">{[book.source,book.year].filter(Boolean).join(' · ')}</p><h3>{book.title}</h3><p className="muted">{author(book)}</p>{book.moodReason&&<p className="reason">{book.moodReason}</p>}{book.description&&<details><summary>About this book</summary><p>{book.description}</p></details>}<div className="button-row">{classic?<Link className="button small" to={'/read/'+classic.id}>Read free</Link>:https(book.previewLink||book.infoLink)&&<a className="button secondary small" href={https(book.previewLink||book.infoLink)} target="_blank" rel="noreferrer">{book.previewLink?'Preview':'Book details'} ↗</a>}<button disabled={busy||saved} className="button secondary small" onClick={async()=>{setBusy(true);setError('');try{await save(book);setSaved(true)}catch(e){setError(message(e))}finally{setBusy(false)}}}>{saved?<FiCheck/>:<FiBookmark/>}{saved?'Saved':'Save'}</button></div><Notice>{error}</Notice></div></article>}
function Results({books,classicBooks=[],mood}){return <div className="catalog-grid">{books.map((b,i)=><BookCard key={(b.googleId||b.infoLink||b.title)+i} book={b} index={i} save={book=>saveBook(book,mood)} classic={matchClassic(b,classicBooks)}/>)}</div>}
export function Catalog(){
 const {books:classicBooks}=useClassics(),[params]=useSearchParams(),preset=params.get('genre')?.slice(0,120)||''
 const [query,Q]=useState(preset),[field,F]=useState(preset?'genre':'all'),[year,Y]=useState(''),[language,L]=useState(''),[sort,S]=useState('relevance'),[books,B]=useState([]),[status,U]=useState(''),[busy,W]=useState(false),[page,P]=useState(1),[last,A]=useState(null)
 const requestId=useRef(0)
 async function search(p,filters={q:query,field,year,language}){
  const id=++requestId.current;W(true);U('');B([])
  try{const {data}=await getCatalog('/books/search',{...filters,page:p});if(id!==requestId.current)return;B(data.books||[]);P(p);A(filters);if(!data.books?.length)U('No matching books on this page. Try a different search.')}
  catch(e){if(id===requestId.current)U(message(e))}
  finally{if(id===requestId.current)W(false)}
 }
 useEffect(()=>{if(preset.length>=2){Q(preset);F('genre');Y('');L('');search(1,{q:preset,field:'genre',year:'',language:''})}else{requestId.current++;Q('');F('all');Y('');L('');B([]);A(null);U('');W(false)}return()=>{requestId.current++}},[preset])
 const list=[...books].sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='newest'?(b.year||0)-(a.year||0):0)
 return <section className="wrap"><Heading eyebrow="The bookshop" title="Find your next chapter.">Explore by title, author, genre or ISBN.</Heading><form className="filters" onSubmit={e=>{e.preventDefault();search(1)}}><label className="wide">Search<input required minLength={2} maxLength={120} value={query} onChange={e=>Q(e.target.value)} placeholder="Search the shelves…"/></label><label>Search by<select value={field} onChange={e=>F(e.target.value)}>{[['all','Everything'],['title','Title'],['author','Author'],['genre','Genre'],['isbn','ISBN']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>First published<input value={year} onChange={e=>Y(e.target.value)} pattern="[0-9]{4}" placeholder="Any year" inputMode="numeric"/></label><label>Language<select value={language} onChange={e=>L(e.target.value)}>{[['','Any'],['eng','English'],['spa','Spanish'],['fre','French'],['ger','German'],['jpn','Japanese'],['kor','Korean'],['tel','Telugu'],['hin','Hindi']].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label><button disabled={busy} className="button"><FiSearch/> Search</button></form><div className="section-row"><h2>{last?'Search results':'Start exploring'}</h2><label className="inline-label">Sort this page<select value={sort} onChange={e=>S(e.target.value)}><option value="relevance">Relevance</option><option value="title">Title A–Z</option><option value="newest">Newest first</option></select></label></div>
 {busy?<SkeletonGrid kind="catalog" label="Looking through the shelves…"/>:<><Notice>{status}</Notice>{last?<><Results books={list} classicBooks={classicBooks}/><div className="pagination"><button disabled={page<=1} onClick={()=>search(page-1,last)}>Previous</button><span>Page {page}</span><button disabled={!books.length||page>=50} onClick={()=>search(page+1,last)}>Next</button></div></>:<div className="title-grid">{classicBooks.map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>}</>}</section>
}
export function Discover(){
 const {user}=useAuth(),{selection,choose}=useMood(),{books:classicBooks,loading:classicsLoading}=useClassics()
 const [description,D]=useState(''),[books,B]=useState([]),[note,N]=useState(''),[error,E]=useState(''),[busy,W]=useState(false),[finished,F]=useState(false),[resultMood,R]=useState(null)
 const pending=useRef(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 useEffect(()=>{if(!user){pending.current?.abort();W(false);B([]);N('');E('');F(false);D('')}},[user?.id])
 function reset(){pending.current?.abort();pending.current=null;W(false);B([]);N('');E('');F(false);R(null)}
 async function recommend(e){
  e.preventDefault();if(!selection&&description.trim().length<3)return
  reset();const localMood=selection||suggestedMood(description)
   if(!selection&&localMood)choose(localMood)
   R(localMood)
   if(!user){F(true);N(localMood?'These free books are broad atmosphere matches, not personalized matches to every detail.':'Choose an atmosphere or describe a genre, such as romance, fantasy or mystery.');return}
   const controller=new AbortController();pending.current=controller;W(true)
  try{
   const {data}=await api.post('/books/recommend',{mood:selection||'auto',description:description.trim()},{signal:controller.signal,timeout:25000})
   if(controller.signal.aborted)return
   const resolved=moodProfile(data.mood)?data.mood:null
   if(!selection&&resolved)choose(resolved)
   R(resolved);B(data.books||[]);N(data.aiNote||'Here are your catalog matches.');F(true)
  }catch(e){if(!controller.signal.aborted){E('Live recommendations could not be loaded. Your free atmosphere picks are still available below. Please try again.');F(true)}}
  finally{if(!controller.signal.aborted)W(false)}
 }
 const picks=matchingClassics(classicBooks,selection)
 return <section className="wrap discover-room"><Heading eyebrow="Discover your next read" title="What would feel right today?">Choose a reading atmosphere or tell us in your own words what kind of story you need.</Heading>
 <form onSubmit={recommend}><MoodChoices onChange={reset}/><Atmosphere id={selection} onClear={reset}/>
 <label className="description-field">{selection?'Anything else you’d like? (optional)':'Tell us what you’d like to read'}<textarea value={description} onChange={e=>{reset();D(e.target.value)}} maxLength={1000} placeholder="A comforting story, a slow-burn romance, a mystery without violence…"/></label>
 <p className="fineprint mood-privacy">{user?'Your description stays out of your profile and is sent to the recommendation service only when you request suggestions.':'Browse free mood matches locally. Sign in to request personalized catalog recommendations.'}</p>
 <div className="button-row"><button className="button" disabled={busy||(!selection&&description.trim().length<3)}>{busy?'Finding real books…':'Find my next read'} <FiArrowRight/></button>{!user&&<Link to="/login?next=discover" className="read-link">Sign in for personalized matches <FiArrowRight/></Link>}</div></form>
 {busy?<div className="mood-results"><h2>Finding your next read…</h2><SkeletonGrid kind="catalog" label="Checking real books…"/></div>:<><Notice>{error}</Notice>{finished&&<div className="mood-results" role="region" aria-label="Recommendation results"><h2>{resultMood?moodProfile(resultMood).title:'Your book matches'}</h2><Notice>{note}</Notice>{books.length?<Results books={books} classicBooks={classicBooks} mood={resultMood||'cozy'}/>:!selection&&<p><Link className="read-link" to="/read-free">Browse all free books <FiArrowRight/></Link></p>}</div>}</>}
 {selection&&<section className="mood-results"><div className="section-row"><div><h2>Read right here</h2><p className="muted">{picks.length?'A few complete classics selected for this atmosphere, independent of any written preferences.':'Explore the full free collection; we don’t have a close mood match in our small collection yet.'}</p></div><Link className="read-link" to="/read-free">All free books <FiArrowRight/></Link></div>{classicsLoading?<SkeletonGrid count={2}/>:picks.length>0&&<div className="title-grid mood-classics">{picks.map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>}</section>}
 <div className="explore-grid discover-media"><Link className="explore-card" to="/manhwa"><h3>Explore manhwa</h3><p>Find stories by genre and status.</p></Link><Link className="explore-card" to="/anime"><h3>Explore anime</h3><p>Find your next watch by genre and score.</p></Link></div></section>
}
