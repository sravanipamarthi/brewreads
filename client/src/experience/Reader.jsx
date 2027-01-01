import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {FiArrowLeft,FiBookmark,FiX,FiChevronLeft,FiChevronRight,FiInfo} from 'react-icons/fi'
import {api} from '../lib/api'
import {getCatalog} from '../lib/catalogCache'
import {useAuth} from '../context/AuthContext'
import {message,getStored,store,https,author,Notice,Heading,useClassics,saveBook,matchClassic,SkeletonGrid} from './shared'
import {ThemeToggle,useTheme} from './Theme'
import {paginateAsync,pageForOffset,legacyOffset} from './pagination'
function Leaf({page,number,side,hidden=false}){
 return <div className={'paper-leaf '+side} aria-hidden={hidden||undefined}>
   <div className="paper-text">{page?.lines.map((line,i)=><div className="paper-line" key={i}><span style={line.scale<1?{display:'inline-block',transform:'scaleX('+line.scale+')',transformOrigin:'left center'}:undefined}>{line.text||'\u00a0'}</span></div>)}</div>
   <span className="page-num">{page?number:''}</span>
 </div>
}
export function Reader(){
 const {id}=useParams(),{user}=useAuth(),[params,setParams]=useSearchParams(),cloud=params.get('resume')==='cloud'
 const consumeResume=()=>setParams(old=>{const next=new URLSearchParams(old);next.delete('resume');return next},{replace:true})
 return <BookReader key={(user?.id||'guest')+':'+id} id={id} user={user} cloud={cloud} consumeResume={consumeResume}/>
}
function BookReader({id,user,cloud,consumeResume}){
 const {theme}=useTheme()
 const {books}=useClassics(),book=books.find(b=>b.id===id)
 const key='brewreads:page:'+(user?.id||'guest')+':'+id,offsetKey=key+':word'
 const [edition,I]=useState(null),[error,E]=useState(''),[loading,W]=useState(true),[offset,P]=useState(0),[font,F]=useState(()=>getStored('brewreads:reader-font',19)),[tone,T]=useState(()=>getStored('brewreads:reader-paper',theme==='dark'?'night':'paper')),[turn,A]=useState(null),[shelfMessage,M]=useState(''),[fit,Q]=useState(null),[saving,V]=useState(false)
 const probe=useRef(null),timer=useRef(null),license=useRef(null),touch=useRef(null),turnLock=useRef(false)
 useEffect(()=>{
   let active=true
   const cloudRequest=cloud&&user?api.get('/personal/bookmarks/'+encodeURIComponent(id)).then(({data})=>data.bookmark).catch(()=>null):Promise.resolve(null)
   Promise.all([getCatalog('/experience/classics/'+encodeURIComponent(id)),cloudRequest]).then(([{data},bookmark])=>{
     if(active){
       const local=Math.max(0,Number(getStored(offsetKey,null)??legacyOffset(data.text,Number(getStored(key,0))||0))||0)
       P(bookmark?.offset??local);I(data)
       if(cloud){
         if(!bookmark)M('Account bookmark unavailable. Opened the place saved on this device instead.')
         else store(offsetKey,bookmark.offset)
         consumeResume()
       }
     }
   }).catch(e=>{if(active)E(message(e))}).finally(()=>{if(active)W(false)})
   return()=>{active=false;clearTimeout(timer.current)}
 },[id,key,offsetKey,user?.id])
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
 const [layout,setLayout]=useState(null)
 useEffect(()=>{
   if(!edition||!fit)return
   let active=true
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.font=font+'px Georgia, "Times New Roman", serif'
   paginateAsync(edition.text,fit.width,fit.height,font*1.5,word=>ctx.measureText(word).width,()=>!active)
     .then(pages=>{if(active&&pages)setLayout({pages,fit,font,edition})})
     .catch(()=>{if(active)E('The reader could not fit this edition. Please reload and try again.')})
   return()=>{active=false}
 },[edition,fit,font])
 const pages=layout?.fit===fit&&layout?.font===font&&layout?.edition===edition?layout.pages:[]
 const count=pages.length,step=fit?.step||2
 const pos=Math.floor(pageForOffset(pages,offset)/step)*step
 const total=pages[count-1]?.end||0
 const progress=total?Math.floor((pages[Math.min(count-1,pos+step-1)]?.end||0)/total*100):0
 useEffect(()=>{if(count){store(offsetKey,offset);store('brewreads:last-read:'+(user?.id||'guest'),{id})}},[offsetKey,offset,count,id,user?.id])
 useEffect(()=>{store('brewreads:reader-font',font);store('brewreads:reader-paper',tone)},[font,tone])
 useEffect(()=>{clearTimeout(timer.current);turnLock.current=false;A(null)},[fit,font])
 function finish(next){if(pages[next])P(pages[next].start);A(null);turnLock.current=false;clearTimeout(timer.current)}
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
 async function save(){
   if(saving||!count)return
   V(true);M('')
   const token=sessionStorage.getItem('token')
   const sameSession=()=>sessionStorage.getItem('token')===token
   let cloudSaved=false
   try{
     await api.put('/personal/bookmarks/'+encodeURIComponent(id),{offset:Math.min(total-1,Math.max(0,offset))})
     cloudSaved=true
     if(!sameSession())return
     let {data}=await api.get('/books/shelf')
     if(!sameSession())return
     let item=data.readings.find(b=>b.googleId==='pg:'+id||matchClassic(b,[book]))
     if(!item){const result=await saveBook(book);item=result.data.reading}
     if(!sameSession())return
     await api.patch('/books/progress/'+item._id,{progress})
     M('Saved your place to your account and updated library progress.')
   }catch(e){M(cloudSaved?'Account bookmark saved, but library progress could not be updated.':message(e))}
   finally{V(false)}
 }
 if(loading)return <section className="wrap" role="status"><SkeletonGrid label="Opening your book…" count={2}/></section>
 if(error||!edition)return <section className="wrap"><Heading title="Unable to open this edition"/><Notice>{error}</Notice><Link className="button" to="/read-free">Back to reading room</Link></section>
 const forward=turn?.direction===1
 const left=turn&&step===2&&!forward?turn.next:turn&&step===1?turn.next:pos
 const right=turn&&forward?turn.next+1:pos+1
 const front=forward?pos+step-1:pos,back=forward?turn?.next:turn?.next+step-1
 return <section className={'reader-wrap immersive-reader '+tone} style={{'--reading-size':font+'px'}}>
 <div className="reader-toolbar"><Link to="/read-free"><FiArrowLeft/> Collection</Link><div className="reader-title"><strong>{book?.title||'Reading room'}</strong><small>{book&&author(book)}</small></div><div className="reader-controls"><ThemeToggle/><label>Text <select aria-label="Text size" value={font} onChange={e=>F(+e.target.value)}><option value="17">Small</option><option value="19">Medium</option><option value="22">Large</option></select></label><label>Paper <select aria-label="Paper color" value={tone} onChange={e=>T(e.target.value)}><option value="paper">Cream</option><option value="white">White</option><option value="night">Night</option></select></label></div></div>
 <div className="reader-stage">
   <button className="page-arrow" aria-label="Previous page" title="Previous page (←)" onClick={()=>move(-1)} disabled={!count||!pos||!!turn}><FiChevronLeft/></button>
   <div className="open-book" aria-label="Open book" onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]}} onTouchEnd={e=>{if(!touch.current)return;const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1];touch.current=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5&&!window.getSelection()?.toString())move(dx<0?1:-1)}}>
     <div className="paper-probe" ref={probe} aria-hidden="true"/>
     {!count&&<div className="reader-loading" role="status">Fitting pages…</div>}<Leaf page={pages[left]} number={left+1} side="left"/>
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
   <div className="reader-progress" role="status"><span>{count?'Page '+(pos+1)+(step===2&&pos+1<count?'–'+(pos+2):'')+' of '+count:'Fitting pages…'}</span><progress value={progress} max="100" aria-label="Reading progress"/><small>{progress}% read · {user?'Bookmark to sync':'Device place saved'}</small></div>
   {user&&book?<button className="reader-icon" title="Save bookmark to account and update library" aria-label="Save bookmark to account and update library" disabled={!count||saving||!!turn} onClick={save}><FiBookmark/></button>:<Link className="reader-icon" title="Sign in to save" aria-label="Sign in to save" to="/login"><FiBookmark/></Link>}
 </div>
 {shelfMessage&&<button className="reader-toast" role="status" onClick={()=>M('')}>{shelfMessage} <FiX/></button>}
 <dialog className="reader-license" ref={license}><button className="text-button" onClick={()=>license.current?.close()}>Close <FiX/></button><h2>About this edition</h2><p>Project Gutenberg edition · Public domain in the USA; verify local copyright laws elsewhere.</p><a className="read-link" href={'https://www.gutenberg.org/ebooks/'+id} target="_blank" rel="noreferrer">Source edition</a> · <a className="read-link" href="https://www.gutenberg.org/policy/license" target="_blank" rel="noreferrer">Full license</a><details className="license"><summary>Original edition notices and license text</summary><pre>{edition.notice+'\n\n'+edition.license}</pre></details></dialog>
 </section>
}
