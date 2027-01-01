import {useEffect,useRef,useState} from 'react'
import {Link,useLocation as useRouteLocation} from 'react-router-dom'
import {FiArrowRight,FiCoffee,FiMapPin,FiNavigation,FiExternalLink,FiSearch,FiWifi,FiCopy} from 'react-icons/fi'
import {api} from '../lib/api'
import {getCatalog} from '../lib/catalogCache'
import {SkeletonGrid} from './shared'
import cafeImage from '../assets/bookshop.jpg'

const mapsSearch=query=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)
const directions=cafe=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(cafe.lat+','+cafe.lon)
const external={target:'_blank',rel:'noopener noreferrer'}
const doorDash='https://www.doordash.com/'
const uberEats='https://www.ubereats.com/near-me/coffee-and-tea'
const distance=m=>m!=null?(m/1000).toFixed(m<1000?1:0)+' km from search area':null
function DeliveryLinks(){return <div className="button-row"><a className="button" href={doorDash} {...external}>DoorDash <FiExternalLink/></a><a className="button secondary" href={uberEats} {...external}>Uber Eats <FiExternalLink/></a></div>}
function CafeCard({cafe}){
 const [copied,C]=useState(false)
 const [notice,N]=useState('')
 return <article className="nearby-card">
 <div className="nearby-card-top"><div className="cafe-symbol"><FiCoffee/></div><div><h3>{cafe.name}</h3>{distance(cafe.distance)&&<p className="card-meta">{distance(cafe.distance)} · straight-line estimate</p>}</div></div>
 <p className="muted">{cafe.address}</p>{cafe.wifi&&<p className="cafe-wifi"><FiWifi/> {cafe.wifi}</p>}
 <div className="button-row"><a className="button small" href={directions(cafe)} {...external}><FiNavigation/> Directions</a><a className="button secondary small" href={mapsSearch(cafe.name+' '+cafe.address)} {...external}>Photos &amp; reviews <FiExternalLink/></a></div>
 <button className="text-button" onClick={async()=>{try{await navigator.clipboard.writeText(cafe.name);C(true);N('')}catch{N('Copy the café name manually.')}}}><FiCopy/> {copied?'Name copied':'Copy name for delivery search'}</button>
 {notice&&<p role="status" className="muted">{notice}</p>}
 </article>
}
export default function CoffeeCorner(){
 const from=useRouteLocation().state?.from,returnBook=typeof from==='string'&&/^\/read\/\d+\/?$/.test(from) ? from : null
 const [area,A]=useState(''),[radius,R]=useState(8000),[status,S]=useState('checking'),[busy,B]=useState(false),[notice,N]=useState(''),[result,D]=useState(null),[mapQuery,Q]=useState('coffee shops near me')
 const mounted=useRef(true),request=useRef(0)
 useEffect(()=>{mounted.current=true;let active=true;getCatalog('/cafes/status').then(({data})=>{if(active)S(data.enabled?'ready':'disabled')}).catch(()=>{if(active)S('unavailable')});return()=>{active=false;mounted.current=false;request.current++}},[])
 async function lookup(body,query,id){
   if(!mounted.current||id!==request.current)return
   Q(query);B(true);N('');D(null)
   try{const {data}=await api.post('/cafes/nearby',body,{timeout:26000})
     if(mounted.current&&id===request.current)D(data)
   }catch(e){if(mounted.current&&id===request.current)N(e.response?.data?.message||'The café directory could not respond. Try Maps below.')}
   finally{if(mounted.current&&id===request.current)B(false)}
 }
 function useLocation(){
   if(!navigator.geolocation){N('Location is not available. Search by city or postal code instead.');return}
   const id=++request.current;B(true);N('');D(null)
   navigator.geolocation.getCurrentPosition(({coords})=>{
     if(!mounted.current||id!==request.current)return
     const lat=Math.round(coords.latitude*100)/100,lon=Math.round(coords.longitude*100)/100
     lookup({lat,lon,radius},'coffee shops near '+lat+','+lon,id)
   },()=>{if(mounted.current&&id===request.current){B(false);N('Location access was unavailable. Try entering a city or postal code.')}},{enableHighAccuracy:false,timeout:10000,maximumAge:120000})
 }
 function search(e){
   e.preventDefault();const text=area.trim()
   if(text.length<2)return
   const query='coffee shops near '+text
   Q(query)
   if(status!=='ready'){D(null);N('Live listings require the café directory connection. Open Maps to search this area.');return}
   lookup({area:text,radius},query,++request.current)
 }
 return <section className="wrap coffee-corner">
 <div className="coffee-intro"><div><p className="eyebrow">Coffee corner</p><h1>Good books.<br/>Better coffee.</h1><p className="muted">Find a quiet spot to read, or bring a little café comfort to your own reading nook.</p><Link className="read-link" to={returnBook||"/read-free"}>{returnBook?"Back to your book":"Back to the reading room"} <FiArrowRight/></Link></div><div className="coffee-art" style={{backgroundImage:'linear-gradient(0deg,#251a1480,#251a140a),url('+cafeImage+')'}}><div className="coffee-art-label"><FiCoffee/><span>Make time for yourself.</span></div></div></div>
 <div className="coffee-layout">
 <div>
 <section className="panel cafe-finder"><div><h2>Find a café</h2><p className="muted">Use your approximate location or enter a city, region and country.</p></div>
 <button className="button" onClick={useLocation} disabled={busy||status!=='ready'}><FiMapPin/> Use my location</button>
 <form onSubmit={search} className="cafe-search"><label>City or postal code<input value={area} onChange={e=>A(e.target.value)} required minLength={2} maxLength={100} placeholder="e.g. New Paltz, NY, USA"/></label><label>Radius<select value={radius} onChange={e=>R(Number(e.target.value))}><option value={3000}>3 km</option><option value={8000}>8 km</option><option value={15000}>15 km</option></select></label><button className="button secondary" disabled={busy}><FiSearch/> Search</button></form>
 <p className="fineprint">Only a rounded location is sent for a nearby search. We don't save it to your profile. Don't enter your home address.</p>
 {status==='checking'&&<p role="status" className="muted">Checking café directory…</p>}
 {status==='disabled'&&<p className="notice">Live café listings are not connected yet. Maps and order links still work.</p>}
 {status==='unavailable'&&<p className="notice">The directory is unavailable right now. Maps and order links still work.</p>}
 {notice&&<p className="notice" role="status">{notice}</p>}
 <a className="read-link" href={mapsSearch(mapQuery)} {...external}><FiMapPin/> Search cafés on Google Maps <FiExternalLink/></a>
 </section>
 {busy?<SkeletonGrid kind="catalog" label="Finding nearby cafés…" count={4}/>:result&&<section className="cafe-results"><h2>Cafés near {result.label}</h2><p className="muted">{result.cafes.length?result.cafes.length+' places within about '+result.radius/1000+' km of the search area.':'No named cafés were found. Try a wider radius or Maps.'}</p><div className="nearby-grid">{result.cafes.map(cafe=><CafeCard key={cafe.id} cafe={cafe}/>)}</div><p className="fineprint">Place data: <a href="https://www.geoapify.com/" {...external}>Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" {...external}>© OpenStreetMap contributors (ODbL)</a>. Listings can be incomplete. Check hours, pictures, ratings and availability in Maps before visiting.</p></section>}
 </div>
 <aside className="panel coffee-delivery"><FiCoffee/><h2>Stay in. Sip slowly.</h2><p>Order coffee, tea or a snack for your reading session.</p><DeliveryLinks/><p className="fineprint">These links open the delivery services independently. Search for your café there; not every café delivers. Availability, fees and payment are handled by the provider.</p><div className="coffee-delivery-bottom"><h3>While you wait</h3><Link className="read-link" to="/read-free">Open a free book <FiArrowRight/></Link></div></aside>
 </div></section>
}
