import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {FiArrowRight,FiArrowLeft,FiBookOpen,FiBookmark,FiCoffee,FiHeadphones,FiSearch,FiX,FiPlus,FiCheck,FiFilm,FiChevronLeft,FiChevronRight,FiInfo} from 'react-icons/fi'
import {api} from '../lib/api'
import {paginate,pageForOffset,legacyOffset} from './pagination'
import {SpotifyEmbed} from './SpotifyEmbed'
import {useAuth} from '../context/AuthContext'
import cafeImage from '../assets/bookshop.jpg'
const message=e=>e.response?.data?.message||'Something went wrong. Please try again.'
const getStored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{/* private browsing */}}
const https=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch{return null}}
const themes=['#623e34','#54634b','#854b36','#56606a']
const author=b=>(b.authors||[]).join(', ')
const moods=[['cozy','A quiet escape','Gentle, intimate stories'],['romantic','A little romance','Love and longing'],['adventurous','Beyond the familiar','Adventure and fantasy'],['curious','Something to think about','Ideas and mysteries'],['calm','Slow down','Reflective and comforting'],['focused','Find your focus','Learning and personal growth'],['melancholy','In my feelings','Emotional, thoughtful stories'],['happy','Lift my spirits','Warmth and humor']]
function Notice({children}){return children?<p className="notice" role="status">{children}</p>:null}
function Heading({eyebrow,title,children}){return <div className="section-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children&&<p className="muted">{children}</p>}</div>}
function Cover({book,index=0}){const [broken,setBroken]=useState(false);return <div className="cover" style={{background:themes[index%themes.length]}}>{!broken&&https(book.thumbnail||book.image)?<img src={https(book.thumbnail||book.image)} alt="" loading="lazy" onError={()=>setBroken(true)}/>:<div className="cover-type"><FiBookOpen/><span>{book.title}</span><small>{author(book)}</small></div>}</div>}
function useClassics(){const [books,setBooks]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);useEffect(()=>{let active=true;api.get('/experience/classics').then(({data})=>{if(active)setBooks(data.books)}).catch(e=>{if(active)setError(message(e))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);return {books,error,loading}}
function ClassicCard({book,index}){return <article className="title-card"><Link to={'/read/'+book.id}><Cover book={book} index={index}/><span className="card-meta">{book.genre} · {book.year}</span><h3>{book.title}</h3><p>{author(book)}</p><span className="read-link">Read free <FiArrowRight/></span></Link></article>}
export function Home(){
 const {user}=useAuth(), {books,error,loading}=useClassics()
 const [turn,setTurn]=useState(false)
 return <><section className="hero"><div className="hero-copy"><p className="eyebrow">Your digital reading café</p><h1>Stay a little.<br/>Read a <em>little more.</em></h1><p>A corner for the stories you love, the worlds you discover, and the music that makes you want to stay.</p><div className="button-row"><Link className="button" to="/read-free">Open a book <FiArrowRight/></Link><Link className="button secondary" to={user?'/discover':'/signup'}>{user?'Find your next story':'Make yourself at home'}</Link></div></div><div className="hero-art" style={{backgroundImage:'linear-gradient(0deg,#251a14a0,#251a140a),url('+cafeImage+')'}}><button className={'hero-book '+(turn?'turned':'')} onClick={()=>setTurn(v=>!v)} aria-label="Turn the illustrated book page"><div className="hero-leaf left"><small>BREWREADS</small><h2>Between<br/>the pages.</h2><p>Every story is a place to go.</p></div><div className="hero-leaf right"><FiCoffee/><p>Take a breath.<br/>There is no rush.</p><small>TURN THE PAGE ↗</small></div><div className="hero-flap"><span>One more page.</span></div></button></div></section>
 <section className="wrap home-section"><div className="section-row"><div><p className="eyebrow">The reading room</p><h2>Read something timeless.</h2></div><Link to="/read-free" className="read-link">Browse the collection <FiArrowRight/></Link></div><Notice>{error}</Notice>{loading?<p>Opening the collection…</p>:<div className="title-grid">{books.map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>}</section>
 <section className="wrap home-section"><div className="section-row"><div><p className="eyebrow">Explore</p><h2>Stories in every form.</h2></div></div><div className="explore-grid">{[['/books','Books','Find a novel for your next quiet evening.',FiBookOpen],['/manhwa','Manhwa','Discover worlds told in panels.',FiBookmark],['/anime','Anime','Find the next world to get lost in.',FiFilm]].map(([url,title,desc,Icon])=><Link className="explore-card" key={url} to={url}><Icon/><h3>{title}</h3><p>{desc}</p><FiArrowRight/></Link>)}</div></section></>
}
export function ReadFree(){const {books,error,loading}=useClassics();return <section className="wrap"><Heading eyebrow="The reading room" title="Open a book. Stay awhile.">Complete, curated public-domain editions. Free to read inside BrewReads.</Heading><Notice>{error}</Notice>{loading?<p>Loading collection…</p>:<div className="title-grid">{books.map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>}<p className="fineprint">Editions sourced from Project Gutenberg and verified as public domain in the United States. Check local copyright laws if reading elsewhere.</p></section>}
function BookCard({book,index,save,classic}){const [busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState('');return <article className="catalog-card"><Cover book={book} index={index}/><div><p className="card-meta">{[book.source,book.year].filter(Boolean).join(' · ')}</p><h3>{book.title}</h3><p className="muted">{author(book)}</p>{book.moodReason&&<p className="reason">{book.moodReason}</p>}{book.description&&<details><summary>About this book</summary><p>{book.description}</p></details>}<div className="button-row">{classic?<Link className="button small" to={'/read/'+classic.id}>Read free</Link>:https(book.previewLink||book.infoLink)&&<a className="button secondary small" href={https(book.previewLink||book.infoLink)} target="_blank" rel="noreferrer">{book.previewLink?'Preview':'Book details'} ↗</a>}<button disabled={busy||saved} className="button secondary small" onClick={async()=>{setBusy(true);setError('');try{await save(book);setSaved(true)}catch(e){setError(message(e))}finally{setBusy(false)}}}>{saved?<FiCheck/>:<FiBookmark/>}{saved?'Saved':'Save'}</button></div><Notice>{error}</Notice></div></article>}
const saveBook=book=>api.post('/books/save',{...book,mood:'cozy',authors:book.authors||[],type:'book'})
const matchClassic=(book,books)=>books.find(c=>book.googleId===c.googleId||((book.title||'').toLowerCase().replace(/[’']/g,'').split(':')[0]===c.title.toLowerCase().replace(/[’']/g,'')&&c.authors.some(a=>book.authors?.some(b=>a.toLowerCase().split(' ').sort().join(' ')===b.toLowerCase().replace(',','').split(' ').sort().join(' ')))))
function Results({books,classicBooks=[]}){return <div className="catalog-grid">{books.map((b,i)=><BookCard key={(b.googleId||b.infoLink||b.title)+i} book={b} index={i} save={saveBook} classic={matchClassic(b,classicBooks)}/>)}</div>}
export function Catalog(){
 const {books:classicBooks}=useClassics()
 const [query,Q]=useState(''),[field,F]=useState('all'),[year,Y]=useState(''),[language,L]=useState(''),[sort,S]=useState('relevance'),[books,B]=useState([]),[status,U]=useState(''),[busy,W]=useState(false),[page,P]=useState(1),[last,A]=useState(null)
 async function search(p,filters={q:query,field,year,language}){W(true);U('');B([]);try{const {data}=await api.get('/books/search',{params:{...filters,page:p}});B(data.books||[]);P(p);A(filters);if(!data.books?.length)U('No matching books on this page. Try a different search.')}catch(e){U(message(e))}finally{W(false)}}
 const list=[...books].sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='newest'?(b.year||0)-(a.year||0):0)
 return <section className="wrap"><Heading eyebrow="The bookshop" title="Find your next chapter.">Explore by title, author, genre or ISBN.</Heading><form className="filters" onSubmit={e=>{e.preventDefault();search(1)}}><label className="wide">Search<input required minLength={2} maxLength={120} value={query} onChange={e=>Q(e.target.value)} placeholder="Search the shelves…"/></label><label>Search by<select value={field} onChange={e=>F(e.target.value)}>{[['all','Everything'],['title','Title'],['author','Author'],['genre','Genre'],['isbn','ISBN']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>First published<input value={year} onChange={e=>Y(e.target.value)} pattern="[0-9]{4}" placeholder="Any year" inputMode="numeric"/></label><label>Language<select value={language} onChange={e=>L(e.target.value)}>{[['','Any'],['eng','English'],['spa','Spanish'],['fre','French'],['ger','German'],['jpn','Japanese'],['kor','Korean'],['tel','Telugu'],['hin','Hindi']].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label><button disabled={busy} className="button"><FiSearch/> Search</button></form><div className="section-row"><h2>{last?'Search results':'Start exploring'}</h2><label className="inline-label">Sort this page<select value={sort} onChange={e=>S(e.target.value)}><option value="relevance">Relevance</option><option value="title">Title A–Z</option><option value="newest">Newest first</option></select></label></div>
 {busy?<p>Looking through the shelves…</p>:<><Notice>{status}</Notice>{last?<><Results books={list} classicBooks={classicBooks}/><div className="pagination"><button disabled={page<=1} onClick={()=>search(page-1,last)}>Previous</button><span>Page {page}</span><button disabled={!books.length||page>=50} onClick={()=>search(page+1,last)}>Next</button></div></>:<div className="title-grid">{classicBooks.map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>}</>}</section>
}
export function Discover(){
 const {books:classicBooks}=useClassics(),[mood,M]=useState('cozy'),[description,D]=useState(''),[books,B]=useState([]),[note,N]=useState(''),[error,E]=useState(''),[busy,W]=useState(false)
 async function recommend(e){e.preventDefault();W(true);E('');N('');B([]);try{const {data}=await api.post('/books/recommend',{mood,description});B(data.books||[]);N(data.aiNote||'Here are your catalog matches.')}catch(e){E(message(e))}finally{W(false)}}
 return <section className="wrap"><Heading eyebrow="Discover" title="What are you in the mood for?">A small escape, a new world, or something to think about.</Heading><form onSubmit={recommend}><div className="mood-grid">{moods.map(([id,title,text])=><button key={id} type="button" className={'mood-tile '+(mood===id?'selected':'')} aria-pressed={mood===id} onClick={()=>M(id)}><strong>{title}</strong><span>{text}</span></button>)}</div><label className="description-field">Tell me more<textarea value={description} onChange={e=>D(e.target.value)} required minLength={10} maxLength={1000} placeholder="I want a slow-burn romance set somewhere far away…"/></label><button className="button" disabled={busy}>{busy?'Finding real books…':'Find my next read'} <FiArrowRight/></button></form><Notice>{error||note}</Notice><Results books={books} classicBooks={classicBooks}/><div className="explore-grid discover-media"><Link className="explore-card" to="/manhwa"><h3>Explore manhwa</h3><p>Find stories by genre and status.</p></Link><Link className="explore-card" to="/anime"><h3>Explore anime</h3><p>Find your next watch by genre and score.</p></Link></div></section>
}
function Leaf({page,number,side,hidden=false}){
 return <div className={'paper-leaf '+side} aria-hidden={hidden||undefined}>
   <div className="paper-text">{page?.lines.map((line,i)=><div className="paper-line" key={i}><span style={line.scale<1?{display:'inline-block',transform:'scaleX('+line.scale+')',transformOrigin:'left center'}:undefined}>{line.text||'\u00a0'}</span></div>)}</div>
   <span className="page-num">{page?number:''}</span>
 </div>
}
export function Reader(){
 const {id}=useParams(),{user}=useAuth()
 return <BookReader key={(user?.id||'guest')+':'+id} id={id} user={user}/>
}
function BookReader({id,user}){
 const {books}=useClassics(),book=books.find(b=>b.id===id)
 const key='brewreads:page:'+(user?.id||'guest')+':'+id,offsetKey=key+':word'
 const [edition,I]=useState(null),[error,E]=useState(''),[loading,W]=useState(true),[offset,P]=useState(0),[font,F]=useState(()=>getStored('brewreads:reader-font',19)),[tone,T]=useState(()=>getStored('brewreads:reader-paper','paper')),[turn,A]=useState(null),[shelfMessage,M]=useState(''),[fit,Q]=useState(null)
 const probe=useRef(null),timer=useRef(null),license=useRef(null),touch=useRef(null),turnLock=useRef(false)
 useEffect(()=>{
   let active=true
   api.get('/experience/classics/'+encodeURIComponent(id)).then(({data})=>{
     if(active){P(Math.max(0,Number(getStored(offsetKey,legacyOffset(data.text,Number(getStored(key,0))||0)))||0));I(data)}
   }).catch(e=>{if(active)E(message(e))}).finally(()=>{if(active)W(false)})
   return()=>{active=false;clearTimeout(timer.current)}
 },[id,key,offsetKey])
 useLayoutEffect(()=>{
   if(!probe.current)return
   const element=probe.current
   const update=()=>{
     const {width,height}=element.getBoundingClientRect()
     const step=window.matchMedia('(max-width:720px)').matches?1:2
     if(width>0&&height>0)Q(old=>old&&old.width===Math.floor(width)&&old.height===Math.floor(height)&&old.step===step?old:{width:Math.floor(width),height:Math.floor(height),step})
   }
   update()
   const observer=new ResizeObserver(update);observer.observe(element)
   window.addEventListener('resize',update)
   return()=>{observer.disconnect();window.removeEventListener('resize',update)}
 },[loading,edition])
 const pages=useMemo(()=>{
   if(!edition||!fit)return []
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.font=font+'px Georgia, "Times New Roman", serif'
   return paginate(edition.text,fit.width,fit.height,font*1.5,word=>ctx.measureText(word).width)
 },[edition,fit,font])
 const count=pages.length,step=fit?.step||2
 const pos=Math.floor(pageForOffset(pages,offset)/step)*step
 const total=pages[count-1]?.end||0
 const progress=total?Math.round((pages[Math.min(count-1,pos+step-1)]?.end||0)/total*100):0
 useEffect(()=>{if(count)store(offsetKey,offset)},[offsetKey,offset,count])
 useEffect(()=>{store('brewreads:reader-font',font);store('brewreads:reader-paper',tone)},[font,tone])
 useEffect(()=>{clearTimeout(timer.current);turnLock.current=false;A(null)},[fit,font])
 function finish(next){P(pages[next].start);A(null);turnLock.current=false;clearTimeout(timer.current)}
 function move(direction){
   if(turnLock.current||!count)return
   const next=pos+direction*step
   if(next<0||next>=count)return
   if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish(next);return}
   turnLock.current=true;A({direction,next})
   timer.current=setTimeout(()=>finish(next),800)
 }
 useEffect(()=>{
   const handle=e=>{
     if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest?.('input,select,textarea,button,a,[contenteditable],dialog'))return
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
   }
   window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle)
 })
 async function save(){try{let {data}=await api.get('/books/shelf');let item=data.readings.find(b=>b.googleId==='pg:'+id);if(!item){const result=await saveBook(book);item=result.data.reading}await api.patch('/books/progress/'+item._id,{progress});M('Progress saved.')}catch(e){M(message(e))}}
 if(loading)return <section className="wrap"><p>Opening your book…</p></section>
 if(error||!edition)return <section className="wrap"><Heading title="Unable to open this edition"/><Notice>{error}</Notice><Link className="button" to="/read-free">Back to reading room</Link></section>
 const forward=turn?.direction===1
 const left=turn&&step===2&&!forward?turn.next:turn&&step===1?turn.next:pos
 const right=turn&&forward?turn.next+1:pos+1
 const front=forward?pos+step-1:pos,back=forward?turn?.next:turn?.next+step-1
 return <section className={'reader-wrap immersive-reader '+tone} style={{'--reading-size':font+'px'}}>
 <div className="reader-toolbar"><Link to="/read-free"><FiArrowLeft/> Collection</Link><div className="reader-title"><strong>{book?.title||'Reading room'}</strong><small>{book&&author(book)}</small></div><div className="reader-controls"><label>Text <select aria-label="Text size" value={font} onChange={e=>F(+e.target.value)}><option value="17">Small</option><option value="19">Medium</option><option value="22">Large</option></select></label><label>Paper <select aria-label="Paper color" value={tone} onChange={e=>T(e.target.value)}><option value="paper">Cream</option><option value="white">White</option><option value="night">Night</option></select></label></div></div>
 <div className="reader-stage">
   <button className="page-arrow" aria-label="Previous page" title="Previous page (←)" onClick={()=>move(-1)} disabled={!pos||!!turn}><FiChevronLeft/></button>
   <div className="open-book" aria-label="Open book" onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]}} onTouchEnd={e=>{if(!touch.current)return;const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1];touch.current=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5&&!window.getSelection()?.toString())move(dx<0?1:-1)}}>
     <div className="paper-probe" ref={probe} aria-hidden="true"/>
     <Leaf page={pages[left]} number={left+1} side="left"/>
     {step===2&&<Leaf page={pages[right]} number={right+1} side="right"/>}
     {turn&&<div className={'turning-sheet '+(forward?'forward':'backward')} aria-hidden="true" onAnimationEnd={e=>{if(e.target===e.currentTarget&&turnLock.current)finish(turn.next)}}>
       <div className="sheet-face sheet-front"><Leaf page={pages[front]} number={front+1} side={forward?'right':'left'} hidden/></div>
       <div className="sheet-face sheet-back"><Leaf page={pages[back]} number={back+1} side={forward?'left':'right'} hidden/></div>
     </div>}
   </div>
   <button className="page-arrow" aria-label="Next page" title="Next page (→)" onClick={()=>move(1)} disabled={!count||pos+step>=count||!!turn}><FiChevronRight/></button>
 </div>
 <div className="reader-status">
   <button className="reader-icon" title="Edition and license" aria-label="Edition and license" onClick={()=>license.current?.showModal()}><FiInfo/></button>
   <div className="reader-progress" role="status"><span>{count?'Page '+(pos+1)+(step===2&&pos+1<count?'–'+(pos+2):'')+' of '+count:'Fitting pages…'}</span><progress value={progress} max="100" aria-label="Reading progress"/><small>{progress}% read · place saved on this device</small></div>
   {user&&book?<button className="reader-icon" title="Save progress to library" aria-label="Save progress to library" onClick={save}><FiBookmark/></button>:<Link className="reader-icon" title="Sign in to save" aria-label="Sign in to save" to="/login"><FiBookmark/></Link>}
 </div>
 {shelfMessage&&<button className="reader-toast" role="status" onClick={()=>M('')}>{shelfMessage} <FiX/></button>}
 <dialog className="reader-license" ref={license}><button className="text-button" onClick={()=>license.current?.close()}>Close <FiX/></button><h2>About this edition</h2><p>Project Gutenberg edition · Public domain in the USA; verify local copyright laws elsewhere.</p><a className="read-link" href={'https://www.gutenberg.org/ebooks/'+id} target="_blank" rel="noreferrer">Source edition</a> · <a className="read-link" href="https://www.gutenberg.org/policy/license" target="_blank" rel="noreferrer">Full license</a><details className="license"><summary>Original edition notices and license text</summary><pre>{edition.notice+'\n\n'+edition.license}</pre></details></dialog>
 </section>
}
const genres=[['','All genres'],['1','Action'],['2','Adventure'],['4','Comedy'],['8','Drama'],['10','Fantasy'],['14','Horror'],['22','Romance'],['24','Sci-fi'],['36','Slice of life']]
export function Media({kind}){
 const isAnime=kind==='anime',[q,Q]=useState(''),[genre,G]=useState(''),[status,S]=useState(''),[order,O]=useState('popularity'),[entries,B]=useState([]),[page,P]=useState(1),[hasNext,H]=useState(false),[busy,W]=useState(true),[notice,N]=useState(''),[saved,V]=useState(new Set()),[last,A]=useState({q:'',genre:'',status:'',order:'popularity'})
 const load=async(p,filters)=>{W(true);N('');B([]);try{const {data}=await api.get('/experience/media/'+kind,{params:{...filters,page:p}});B(data.entries);P(p);H(data.hasNext);A(filters);if(!data.entries.length)N('No matching titles. Try another filter.')}catch(e){N(message(e));H(false)}finally{W(false)}}
 useEffect(()=>{load(1,{q:'',genre:'',status:'',order:'popularity'});api.get('/experience/list').then(({data})=>V(new Set(data.entries.filter(x=>x.kind===kind).map(x=>x.externalId)))).catch(()=>{});/* initial search */},[kind])
 return <section className="wrap"><Heading eyebrow={isAnime?'The watch room':'The illustrated shelf'} title={isAnime?'Find your next anime.':'Step into another world.'}>{isAnime?'Discover series and keep track of every episode.':'Discover manhwa and keep track of every chapter.'}</Heading><form className="filters" onSubmit={e=>{e.preventDefault();load(1,{q,genre,status,order})}}><label className="wide">Title<input value={q} onChange={e=>Q(e.target.value)} maxLength={100} placeholder={isAnime?'Search anime…':'Search manhwa…'}/></label><label>Genre<select value={genre} onChange={e=>G(e.target.value)}>{genres.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Status<select value={status} onChange={e=>S(e.target.value)}><option value="">All</option><option value={isAnime?'airing':'publishing'}>Ongoing</option><option value="complete">Complete</option><option value="upcoming">Upcoming</option></select></label><label>Sort by<select value={order} onChange={e=>O(e.target.value)}><option value="popularity">Popularity</option><option value="score">Rating</option><option value="title">Title</option><option value="start_date">Newest</option></select></label><button className="button" disabled={busy}><FiSearch/> Search</button></form><Notice>{notice}</Notice>{busy?<p>Loading the catalog…</p>:<div className="media-grid">{entries.map((b,i)=><article className="title-card" key={b.externalId}><Cover book={b} index={i}/><span className="card-meta">{b.status||'Status unknown'} {b.score?' · ★ '+b.score:''}</span><h3>{b.title}</h3><p>{b.total?b.total+' '+(isAnime?'episodes':'chapters'):'Length not listed'}</p><p className="muted">{b.genres?.join(' · ')}</p><details><summary>Synopsis</summary><p>{b.description||'No synopsis available.'}</p></details><div className="button-row"><button className="button small" disabled={saved.has(b.externalId)} onClick={async()=>{try{await api.post('/experience/list',b);V(old=>new Set([...old,b.externalId]));N('Saved to your library.')}catch(e){N(message(e))}}}>{saved.has(b.externalId)?'Saved':'+ My list'}</button><a className="read-link" href={https(b.url)} target="_blank" rel="noreferrer">Details ↗</a></div></article>)}</div>}<div className="pagination"><button disabled={busy||page===1} onClick={()=>load(page-1,last)}>Previous</button><span>Page {page}</span><button disabled={busy||!hasNext} onClick={()=>load(page+1,last)}>Next</button></div><p className="fineprint">Catalog supplied by Jikan / MyAnimeList. Ratings and availability may change. No copyrighted chapters or videos are hosted here.</p></section>
}
function ListEntry({item,media,onChange,onRemove,classicBooks}){const [progress,P]=useState(item.progress||0),[status,S]=useState(item.status||'planned'),[busy,W]=useState(false),[error,E]=useState('');const classic=matchClassic(item,classicBooks);return <article className="library-entry"><Cover book={item}/><div><h3>{item.title}</h3><p>{media?item.kind:author(item)}</p><div className="inline-label"><label>{media?(item.kind==='anime'?'Episodes':'Chapters'):'Progress %'}<input type="number" min="0" max={media?(item.total||100000):100} value={progress} onChange={e=>P(Number(e.target.value))}/></label>{media&&<label>Status<select value={status} onChange={e=>S(e.target.value)}><option value="planned">Planned</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></label>}</div><div className="button-row"><button className="button small" disabled={busy} onClick={async()=>{W(true);E('');try{await onChange(item,progress,status);E('Saved.')}catch(e){E(message(e))}finally{W(false)}}}>Save progress</button>{classic&&<Link to={'/read/'+classic.id} className="read-link">Read</Link>}<button className="text-button" disabled={busy} onClick={async()=>{if(!window.confirm('Remove this title from your library?'))return;W(true);try{await onRemove(item)}catch(e){E(message(e));W(false)}}}>Remove</button></div><Notice>{error}</Notice></div></article>}
export function Library(){const [books,B]=useState([]),[media,M]=useState([]),[tab,T]=useState('books'),[error,E]=useState(''),[loading,W]=useState(true),{books:classicBooks}=useClassics()
 useEffect(()=>{Promise.allSettled([api.get('/books/shelf'),api.get('/experience/list')]).then(([b,m])=>{if(b.status==='fulfilled')B(b.value.data.readings);if(m.status==='fulfilled')M(m.value.data.entries);if(b.status==='rejected'||m.status==='rejected')E('Some library entries could not be loaded.');W(false)})},[])
 const entries=tab==='books'?books:media.filter(x=>x.kind===tab)
 return <section className="wrap"><Heading eyebrow="Your shelf" title="My library.">A home for your favorite stories and your reading and watching progress.</Heading><div className="tabs">{[['books','Books'],['manhwa','Manhwa'],['anime','Anime']].map(([v,l])=><button className={tab===v?'selected':''} key={v} onClick={()=>T(v)}>{l}</button>)}</div><Notice>{error}</Notice>{loading?<p>Loading your library…</p>:entries.length?<div className="library-grid">{entries.map(item=><ListEntry key={item._id} item={item} media={tab!=='books'} classicBooks={classicBooks} onChange={async(item,progress,status)=>{if(tab==='books'){const {data}=await api.patch('/books/progress/'+item._id,{progress});B(old=>old.map(b=>b._id===item._id?data.reading:b))}else{const {data}=await api.patch('/experience/list/'+item._id,{progress,status});M(old=>old.map(b=>b._id===item._id?data.entry:b))}}} onRemove={async item=>{if(tab==='books'){await api.delete('/books/shelf/'+item._id);B(old=>old.filter(b=>b._id!==item._id))}else{await api.delete('/experience/list/'+item._id);M(old=>old.filter(b=>b._id!==item._id))}}}/>)}</div>:<div className="empty"><FiBookOpen/><h2>Your shelf is waiting.</h2><Link className="button" to={tab==='books'?'/books':'/'+tab}>Explore {tab}</Link></div>}</section>}
export function Auth({signup=false}){const {loginUser}=useAuth(),navigate=useNavigate(),[name,N]=useState(''),[email,E]=useState(''),[password,P]=useState(''),[notice,U]=useState(''),[busy,W]=useState(false);async function submit(e){e.preventDefault();W(true);U('');try{const {data}=await api.post('/auth/'+(signup?'signup':'login'),{name,email,password});loginUser(data.user,data.token);navigate('/')}catch(e){U(message(e))}finally{W(false)}}return <section className="auth-layout"><div className="auth-picture" style={{backgroundImage:'linear-gradient(0deg,#291b15b0,#291b1510),url('+cafeImage+')'}}><h2>A place for the<br/>stories you love.</h2></div><form className="auth-form" onSubmit={submit}><FiCoffee className="auth-icon"/><h1>{signup?'Join the café.':'Welcome back.'}</h1><p className="muted">{signup?'Your next story starts here.':'Pick up where you left off.'}</p>{signup&&<label>Name<input required maxLength={80} autoComplete="name" value={name} onChange={e=>N(e.target.value)}/></label>}<label>Email<input type="email" required autoComplete="email" value={email} onChange={e=>E(e.target.value)}/></label><label>Password<input required type="password" minLength={signup?12:1} autoComplete={signup?'new-password':'current-password'} value={password} onChange={e=>P(e.target.value)}/></label>{signup&&<small>At least 12 characters.</small>}<Notice>{notice}</Notice><button className="button" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'} <FiArrowRight/></button><p>{signup?'Already a member?':'New here?'} <Link to={signup?'/login':'/signup'}>{signup?'Sign in':'Create an account'}</Link></p></form></section>}
export function Account(){const {user,loginUser}=useAuth(),[current,C]=useState(''),[next,N]=useState(''),[notice,M]=useState(''),[busy,W]=useState(false);return <section className="wrap narrow"><Heading eyebrow="Your account" title={user.name||'Profile'}>{user.email}</Heading><form className="panel" onSubmit={async e=>{e.preventDefault();W(true);M('');try{const {data}=await api.patch('/auth/change-password',{currentPassword:current,newPassword:next});loginUser(data.user,data.token);C('');N('');M(data.message)}catch(e){M(message(e))}finally{W(false)}}}><h2>Change password</h2><label>Current password<input required type="password" autoComplete="current-password" value={current} onChange={e=>C(e.target.value)}/></label><label>New password<input required minLength={12} type="password" autoComplete="new-password" value={next} onChange={e=>N(e.target.value)}/></label><button className="button" disabled={busy}>Update password</button><Notice>{notice}</Notice></form></section>}
const playlists=[['Rainy afternoon · Peaceful Piano','37i9dQZF1DX4sWSpwq3LiO'],['Sunday café · Coffee Table Jazz','37i9dQZF1DWVqfgj8NZEp1'],['Quiet focus · lofi beats','37i9dQZF1DWWQRwui0ExPn'],['Romantic escape · Romantic Piano','01ydYOP6ezjfPtDRNFsEVg'],['A new world · Reading Adventure','37i9dQZF1DWUWUfWSLE7dn'],['Slow down · Rain Sounds','3xH4gJ3LrTFWlwjFmboFGJ']]
function playlistId(value){try{const u=new URL(value);const m=u.pathname.match(/^\/playlist\/([A-Za-z0-9]{22})\/?$/);return u.protocol==='https:'&&u.hostname==='open.spotify.com'&&m?m[1]:null}catch{return null}}
export function ListeningRoom(){
 const {user}=useAuth(),key='brewreads:listening:'+(user?.id||'guest')
 const [open,O]=useState(false),[custom,C]=useState(()=>getStored(key,[])),[active,A]=useState(null),[url,U]=useState(''),[name,N]=useState(''),[notice,M]=useState('')
 const select=item=>{A(item);M('');O(true)}
 function add(e){e.preventDefault();const id=playlistId(url);if(!id){M('Paste a public Spotify playlist URL.');return}const item=[name.trim()||'My playlist',id],items=[...custom.filter(x=>x[1]!==id),item].slice(-12);C(items);store(key,items);select(item);U('');N('')}
 return <aside className={'listening '+(open?'expanded':'collapsed')} aria-label="Listening room">
 <button className="listening-toggle" onClick={()=>O(v=>!v)} aria-expanded={open}><FiHeadphones/><span>{active?(open?active[0]:'Music · '+active[0].split(' · ')[0]):'Listening room'}</span><span>{open?'−':'+'}</span></button>
 {active&&<div className="spotify-frame" inert={!open} aria-hidden={!open}>
   <SpotifyEmbed key={active[1]} id={active[1]} name={active[0]} onStart={()=>O(false)}/>
   <div className="player-actions"><button className="text-button" onClick={()=>O(false)}>Minimize &amp; keep listening</button><button className="text-button" onClick={()=>A(null)}><FiX/> Stop</button></div><small>Playback depends on Spotify, account and region.</small>
 </div>}
 {open&&<div className="listen-content"><p className="muted">Choose an atmosphere or bring a playlist of your own.</p><div className="playlist-grid">{[...playlists,...custom].map(item=><button key={item[0]+item[1]} aria-pressed={active?.[1]===item[1]} className={active?.[1]===item[1]?'selected':''} onClick={()=>select(item)}>{item[0]}</button>)}</div><form onSubmit={add}><label>Playlist name<input value={name} maxLength={60} onChange={e=>N(e.target.value)} placeholder="My reading mix"/></label><label>Spotify playlist link<input type="url" required value={url} onChange={e=>U(e.target.value)} placeholder="https://open.spotify.com/playlist/…"/></label><button className="button small"><FiPlus/> Add playlist</button></form>{custom.length>0&&<div className="custom-playlists">{custom.map(item=><button key={item[1]} onClick={()=>{const next=custom.filter(x=>x[1]!==item[1]);C(next);store(key,next);if(active?.[1]===item[1])A(null)}}>Remove {item[0]}</button>)}</div>}<Notice>{notice}</Notice></div>}
 </aside>
}
