import {useState} from 'react'
import {Link} from 'react-router-dom'
import {FiArrowRight,FiBookOpen,FiBookmark,FiCoffee,FiFilm} from 'react-icons/fi'
import {useAuth} from '../context/AuthContext'
import {MoodChoices,useMood} from './Mood'
import {PersonalNook,usePersonalOverview} from './Personal'
import cafeImage from '../assets/bookshop.jpg'
import {Notice,Heading,useClassics,ClassicCard,SkeletonGrid} from './shared'
export function Home(){
 const {user}=useAuth(), {books,error,loading}=useClassics()
 const {selection}=useMood()
 const [turn,setTurn]=useState(false),overview=usePersonalOverview(user?.id)
 return <><section className="hero"><div className="hero-copy"><p className="eyebrow">Your digital reading café</p><h1>How are you <em>feeling today?</em></h1><p>Find a story for the moment you’re in. Choose what would feel right.</p><MoodChoices compact/><div className="button-row"><Link className="button" to="/discover">{selection?"Explore this mood":"Describe what I’m looking for"} <FiArrowRight/></Link><Link className="button secondary" to="/read-free">Open a free book</Link></div></div><div className="hero-art" style={{backgroundImage:'linear-gradient(0deg,#251a14a0,#251a140a),url('+cafeImage+')'}}><button className={'hero-book '+(turn?'turned':'')} onClick={()=>setTurn(v=>!v)} aria-label="Turn the illustrated book page"><div className="hero-leaf left"><small>BREWREADS</small><h2>Between<br/>the pages.</h2><p>Every story is a place to go.</p></div><div className="hero-leaf right"><FiCoffee/><p>Take a breath.<br/>There is no rush.</p><small>TURN THE PAGE ↗</small></div><div className="hero-flap"><span>One more page.</span></div></button></div></section>
 <PersonalNook key={user?.id||'guest'} user={user} books={books} overview={overview}/>
 <section className="wrap home-section"><div className="section-row"><div><p className="eyebrow">The reading room</p><h2>Read something timeless.</h2></div><Link to="/read-free" className="read-link">Browse the collection <FiArrowRight/></Link></div><Notice>{error}</Notice>{loading?<SkeletonGrid label="Opening the collection…"/>:<div className="title-grid">{books.slice(0,4).map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>}</section>
 <section className="wrap home-section"><div className="section-row"><div><p className="eyebrow">Explore</p><h2>Stories in every form.</h2></div></div><div className="explore-grid">{[['/books','Books','Find a novel for your next quiet evening.',FiBookOpen],['/manhwa','Manhwa','Discover worlds told in panels.',FiBookmark],['/anime','Anime','Find the next world to get lost in.',FiFilm]].map(([url,title,desc,Icon])=><Link className="explore-card" key={url} to={url}><Icon/><h3>{title}</h3><p>{desc}</p><FiArrowRight/></Link>)}</div></section><section className="wrap home-section"><Link className="coffee-teaser" to="/cafe"><div><p className="eyebrow">Coffee corner</p><h2>A little something to sip.</h2><p>Find a café nearby or order a treat for your next chapter.</p></div><span className="button"><FiCoffee/> Explore cafés <FiArrowRight/></span></Link></section></>
}
export function ReadFree(){
 const {books,error,loading}=useClassics(),[q,Q]=useState(''),[genre,G]=useState('')
 const genres=[...new Set(books.map(b=>b.genre))].sort()
 const filtered=books.filter(b=>(!genre||b.genre===genre)&&[b.title,...b.authors].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 return <section className="wrap"><Heading eyebrow="The reading room" title="Open a book. Stay awhile.">Complete, curated public-domain editions. Free to read inside BrewReads.</Heading><Notice>{error}</Notice>{loading?<SkeletonGrid label="Loading collection…"/>:<><div className="filters"><label className="wide">Find a free book<input value={q} onChange={e=>Q(e.target.value)} placeholder="Title or author…" maxLength={120}/></label><label>Genre<select value={genre} onChange={e=>G(e.target.value)}><option value="">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}</select></label><button className="button secondary" onClick={()=>{Q('');G('')}}>Clear filters</button></div><p className="card-meta" role="status">{filtered.length} of {books.length} complete books</p>{filtered.length?<div className="title-grid">{filtered.map((book,i)=><ClassicCard key={book.id} book={book} index={i}/>)}</div>:<p className="muted">No matches. Try another title or genre.</p>}</>}<p className="fineprint">Editions sourced from Project Gutenberg and verified as public domain in the United States. Check local copyright laws if reading elsewhere.</p></section>
}
