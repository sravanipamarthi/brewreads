import {useCallback,useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {FiArrowRight,FiBookOpen,FiBookmark,FiCheck,FiEdit2,FiTarget,FiTrash2} from 'react-icons/fi'
import {api} from '../lib/api'
import {author,Cover,getStored,message,Notice} from './shared'
export const favoriteGenres=['Romance','Fantasy','Mystery','Historical fiction','Science fiction','Adventure','Literary fiction','Nonfiction','Poetry','Horror']
export function usePersonalOverview(accountId){
 const [state,Set]=useState({accountId:null,data:null,loading:true,error:''})
 const [revision,R]=useState(0)
 const refresh=useCallback(()=>R(x=>x+1),[])
 useEffect(()=>{
  let active=true
  if(!accountId){Set({accountId:null,data:null,loading:false,error:''});return}
  Set(old=>({accountId,data:old.accountId===accountId?old.data:null,loading:true,error:''}))
  api.get('/personal/overview').then(({data})=>{if(active)Set({accountId,data,loading:false,error:''})})
   .catch(e=>{if(active)Set({accountId,data:null,loading:false,error:message(e)})})
  return()=>{active=false}
 },[accountId,revision])
 return {...(state.accountId===accountId?state:{data:null,loading:!!accountId,error:''}),refresh}
}
function GoalEditor({value,onSaved}){
 const [goal,G]=useState(value.goal),[genres,S]=useState(value.genres),[busy,B]=useState(false),[notice,N]=useState('')
 async function save(e){
  e.preventDefault();B(true);N('')
  try{const {data}=await api.put('/personal/preferences',{goal:Number(goal),genres});G(data.preferences.goal);S(data.preferences.genres);onSaved();N('Reading preferences saved.')}
  catch(e){N(message(e))}finally{B(false)}
 }
 return <form className="nook-editor" onSubmit={save}>
  <label>Book completion goal<input type="number" min="1" max="500" step="1" required value={goal} onChange={e=>G(e.target.value)}/></label>
  <fieldset><legend>Favorite genres (up to five)</legend><div className="genre-pills">{favoriteGenres.map(g=><button key={g} type="button" className={genres.includes(g)?'selected':''} disabled={!genres.includes(g)&&genres.length>=5} aria-pressed={genres.includes(g)} onClick={()=>S(old=>old.includes(g)?old.filter(x=>x!==g):[...old,g])}>{g}</button>)}</div></fieldset>
  <button className="button small" disabled={busy}><FiCheck/> {busy?'Saving…':'Save preferences'}</button>
  <Notice>{notice}</Notice>
 </form>
}
function BookmarkCard({bookmark,remove,busy}){
 return <article className="nook-book">
  <Cover book={bookmark}/>
  <div><p className="card-meta">Saved to your account</p><h3>{bookmark.title}</h3><p className="muted">{author(bookmark)}</p><progress value={bookmark.percent} max="100" aria-label="Approximate bookmark position"/><p className="card-meta">{bookmark.percent}% into the edition</p>
  <div className="button-row"><Link className="button small" to={'/read/'+bookmark.id+'?resume=cloud'}>Continue reading <FiArrowRight/></Link>{remove&&<button className="text-button" disabled={busy} aria-label={'Remove cloud bookmark for '+bookmark.title} onClick={()=>remove(bookmark.id)}><FiTrash2/> Remove bookmark</button>}</div></div>
 </article>
}
export function PersonalNook({user,books=[],overview,full=false}){
 const {data,loading,error,refresh}=overview
 const [editing,E]=useState(false),[removing,R]=useState(''),[notice,N]=useState('')
 const last=getStored('brewreads:last-read:'+(user?.id||'guest'),null),localBook=books.find(b=>b.id===last?.id)
 if(!user&&!localBook)return null
 const latest=data?.bookmarks?.[0],goal=data?.preferences?.goal||12
 async function remove(id){
  if(!window.confirm('Remove the saved account bookmark? Your device bookmark and library book will remain.'))return
  R(id);N('')
  try{await api.delete('/personal/bookmarks/'+id);refresh()}catch(e){N(message(e))}finally{R('')}
 }
 return <section className={full?'personal-nook full-nook':'wrap home-section personal-nook'}>
  <div className="section-row"><div><h2>{full?'Your reading nook':user?'Welcome back, '+(user.name?.split(' ')[0]||'reader')+'.':'Pick up where you left off.'}</h2>{user&&<p className="muted">Your books, your pace, your quiet corner.</p>}</div>{user&&!full&&<Link to="/shelf" className="read-link">My library <FiArrowRight/></Link>}{full&&data&&<button className="button secondary small" onClick={()=>E(x=>!x)}><FiEdit2/> {editing?'Close preferences':'Customize'}</button>}</div>
  {loading&&user&&!data?<div className="panel" role="status">Opening your reading nook…</div>:null}
  {error&&<div className="panel"><Notice>{error}</Notice><button className="button secondary small" onClick={refresh}>Try again</button></div>}
  {data&&<div className="nook-summary">
   <div className="nook-goal panel"><div className="nook-heading"><FiTarget/><h3>Reading goal</h3></div><div className="goal-number">{data.stats.completed}<span> / {goal} books</span></div><progress value={Math.min(data.stats.completed,goal)} max={goal} aria-label="Book completion goal"/><p className="muted">{data.stats.completed>=goal?'Goal reached! Set a new goal whenever you like.':(goal-data.stats.completed)+' more books to reach your goal.'}</p><small>Counts unique completed titles in your current shelf, not yearly totals.</small></div>
   <div className="panel nook-stats"><h3>On your shelf</h3><div><span>{data.stats.saved}</span> Books saved</div><div><span>{data.stats.inProgress}</span> In progress</div><div><span>{data.stats.completed}</span> Completed</div></div>
   <div className="panel nook-genres"><h3>Inspired by you</h3>{data.preferences.genres.length?<div className="genre-pills">{data.preferences.genres.map(g=><Link key={g} to={'/books?genre='+encodeURIComponent(g)}>{g} <FiArrowRight/></Link>)}</div>:<p className="muted">Choose your favorite genres to find more stories you love.</p>}{!full?<Link className="read-link" to="/shelf">Set preferences <FiArrowRight/></Link>:!editing&&<button className="text-button" onClick={()=>E(true)}>Edit preferences</button>}</div>
  </div>}
  {full&&editing&&data&&<GoalEditor value={data.preferences} onSaved={refresh}/>}
  <div className="nook-resume">
   {latest&&<div><h3>Continue reading</h3>{(full?data.bookmarks:[latest]).map(b=><BookmarkCard key={b.id} bookmark={b} remove={full?remove:null} busy={removing===b.id}/>)}</div>}
   {localBook&&<div><h3>On this device</h3><article className="nook-book"><Cover book={localBook}/><div><p className="card-meta">Local reading place</p><h3>{localBook.title}</h3><p className="muted">{author(localBook)}</p><Link className="button small" to={'/read/'+localBook.id}>Resume on this device <FiArrowRight/></Link></div></article></div>}
   {user&&data&&!latest&&!localBook&&<div className="panel nook-empty"><FiBookmark/><div><h3>Your next chapter starts here.</h3><p className="muted">Open a book and use its bookmark button to save your reading place to your account.</p></div><Link className="button small" to="/read-free">Read free <FiBookOpen/></Link></div>}
  </div><Notice>{notice}</Notice>
 </section>
}
