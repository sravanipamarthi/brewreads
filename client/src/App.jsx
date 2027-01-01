import {authReturnPath} from './lib/returnPath'
import {lazy,Suspense} from 'react'
import { Routes, Route, Navigate, NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import {Home,ReadFree} from './experience/Home'
import {MoodProvider,useMood} from './experience/Mood'
import {ListeningRoom} from './experience/ListeningRoom'
import {ThemeProvider,ThemeToggle} from './experience/Theme'
import {SkeletonGrid} from './experience/shared'
const Catalog=lazy(()=>import('./experience/Catalog').then(m=>({default:m.Catalog})))
const Discover=lazy(()=>import('./experience/Catalog').then(m=>({default:m.Discover})))
const Reader=lazy(()=>import('./experience/Reader').then(m=>({default:m.Reader})))
const Media=lazy(()=>import('./experience/Media').then(m=>({default:m.Media})))
const Library=lazy(()=>import('./experience/Media').then(m=>({default:m.Library})))
const Account=lazy(()=>import('./experience/Auth').then(m=>({default:m.Account})))
const Auth=lazy(()=>import('./experience/Auth').then(m=>({default:m.Auth})))
const Cafe=lazy(()=>import('./experience/CoffeeCorner'))
import './experience/cafe.css'
import { FiCoffee, FiHeadphones } from 'react-icons/fi'

export default function App(){return <ThemeProvider><MoodProvider><CafeApp/></MoodProvider></ThemeProvider>}
function CafeApp(){
 const {user,loading,logoutUser}=useAuth()
 const {selection}=useMood()
 const navigate=useNavigate(),location=useLocation(),readerMode=/^\/read\/[^/]+\/?$/.test(location.pathname)
 if(loading)return <div className="loading-screen"><FiCoffee/> Opening the café…</div>
 const guard=element=>user?element:<Navigate to="/login" replace/>
 return <div className={'cafe-app'+(readerMode?' reader-mode':'')} data-atmosphere={selection||'default'}>
  {!readerMode&&<header className="cafe-nav"><Link className="wordmark" to="/"><FiCoffee/> brew<span>reads.</span></Link>
   <nav aria-label="Main navigation">{[['/','Home'],['/discover','Discover'],['/books','Books'],['/read-free','Read free'],['/manhwa','Manhwa'],['/anime','Anime'],['/cafe','Coffee corner'],['/shelf','My library']].map(([to,label])=><NavLink key={to} to={to} end={to==='/'}>{label}</NavLink>)}</nav>
   <div className="nav-account"><ThemeToggle/>{user?<><Link to="/profile">{user.name?.split(' ')[0]||'Profile'}</Link><button className="text-button" onClick={()=>{logoutUser();navigate('/')}}>Sign out</button></>:<Link className="button small" to="/login">Sign in</Link>}</div>
  </header>}
  <main><Suspense fallback={<section className="wrap"><SkeletonGrid label="Opening room…" /></section>}><Routes>
    <Route path="/" element={<Home/>}/><Route path="/login" element={user?<Navigate to={authReturnPath(location.search)} replace/>:<Auth/>}/><Route path="/signup" element={user?<Navigate to={authReturnPath(location.search)} replace/>:<Auth signup/>}/>
    <Route path="/discover" element={<Discover/>} /><Route path="/books" element={guard(<Catalog/>)} />
    <Route path="/cafe" element={<Cafe/>}/><Route path="/read-free" element={<ReadFree/>}/><Route path="/read/:id" element={<Reader/>}/>
    <Route path="/reading" element={<Navigate to="/read-free" replace/>}/>
    <Route path="/manhwa" element={<Media key={'manhwa:'+(user?.id||'guest')} kind="manhwa"/>} /><Route path="/anime" element={<Media key={'anime:'+(user?.id||'guest')} kind="anime"/>} />
    <Route path="/shelf" element={guard(<Library/>)} /><Route path="/profile" element={guard(<Account/>)} />
    {['/mood','/mood-entry','/describe'].map(path=><Route key={path} path={path} element={<Navigate to="/discover" replace/>}/>)}
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></Suspense></main>
  {!readerMode&&<footer className="cafe-footer"><span className="wordmark">brew<span>reads.</span></span><span>A little time for yourself.</span><Link to="/read-free">Free reading</Link><FiHeadphones aria-hidden="true"/></footer>}
  {!/^\/cafe\/?$/.test(location.pathname)&&<Link to="/cafe" className="coffee-shortcut" title="Coffee Corner" aria-label="Open Coffee Corner" state={{from:readerMode?location.pathname:null}}><FiCoffee aria-hidden="true"/></Link>}
  <ListeningRoom key={user?.id||'guest'}/>
 </div>
}
