import {useState,useEffect,useRef} from 'react'
import {FiHeadphones,FiX,FiPlus} from 'react-icons/fi'
import {useAuth} from '../context/AuthContext'
import {getStored,store,https,Notice} from './shared'
import {useMood} from './Mood'
import {moodProfile} from './moodProfiles'
import {SpotifyEmbed} from './SpotifyEmbed'
const playlists=[['Rainy afternoon · Peaceful Piano','37i9dQZF1DX4sWSpwq3LiO'],['Sunday café · Coffee Table Jazz','37i9dQZF1DWVqfgj8NZEp1'],['Quiet focus · lofi beats','37i9dQZF1DWWQRwui0ExPn'],['Romantic escape · Romantic Piano','01ydYOP6ezjfPtDRNFsEVg'],['A new world · Reading Adventure','37i9dQZF1DWUWUfWSLE7dn'],['Slow down · Rain Sounds','3xH4gJ3LrTFWlwjFmboFGJ']]
function playlistId(value){try{const u=new URL(value);const m=u.pathname.match(/^\/playlist\/([A-Za-z0-9]{22})\/?$/);return u.protocol==='https:'&&u.hostname==='open.spotify.com'&&m?m[1]:null}catch{return null}}
export function ListeningRoom(){
 const {user}=useAuth(),key='brewreads:listening:'+(user?.id||'guest')
 const [open,O]=useState(false),[custom,C]=useState(()=>getStored(key,[])),[active,A]=useState(null),[url,U]=useState(''),[name,N]=useState(''),[notice,M]=useState('')
 const {selection,listenRequest}=useMood(),profile=moodProfile(selection),suggestion=profile?playlists[profile.playlist]:null
 const seen=useRef(listenRequest)
 useEffect(()=>{if(seen.current!==listenRequest){seen.current=listenRequest;O(true)}},[listenRequest])
 const select=item=>{A(item);M('');O(true)}
 function add(e){e.preventDefault();const id=playlistId(url);if(!id){M('Paste a public Spotify playlist URL.');return}const item=[name.trim()||'My playlist',id],items=[...custom.filter(x=>x[1]!==id),item].slice(-12);C(items);store(key,items);select(item);U('');N('')}
 return <aside className={'listening '+(open?'expanded':'collapsed')} aria-label="Listening room">
 <button className="listening-toggle" onClick={()=>O(v=>!v)} aria-expanded={open}><FiHeadphones/><span>{active?(open?active[0]:'Music · '+active[0].split(' · ')[0]):'Listening room'}</span><span>{open?'−':'+'}</span></button>
 {active&&<div className="spotify-frame" inert={!open} aria-hidden={!open}>
   <SpotifyEmbed key={active[1]} id={active[1]} name={active[0]} onStart={()=>O(false)}/>
   <div className="player-actions"><button className="text-button" onClick={()=>O(false)}>Minimize &amp; keep listening</button><button className="text-button" onClick={()=>A(null)}><FiX/> Stop</button></div><small>Playback depends on Spotify, account and region.</small>
 </div>}
 {open&&<div className="listen-content"><p className="muted">Choose an atmosphere or bring a playlist of your own.</p>{suggestion&&<div className="mood-listening-pick"><small>For your {profile.room.toLowerCase()} atmosphere</small><button className="button secondary small" onClick={()=>select(suggestion)}>{suggestion[0]}</button></div>}<div className="playlist-grid">{[...playlists,...custom].map(item=><button key={item[0]+item[1]} aria-pressed={active?.[1]===item[1]} className={active?.[1]===item[1]?'selected':''} onClick={()=>select(item)}>{item[0]}</button>)}</div><form onSubmit={add}><label>Playlist name<input value={name} maxLength={60} onChange={e=>N(e.target.value)} placeholder="My reading mix"/></label><label>Spotify playlist link<input type="url" required value={url} onChange={e=>U(e.target.value)} placeholder="https://open.spotify.com/playlist/…"/></label><button className="button small"><FiPlus/> Add playlist</button></form>{custom.length>0&&<div className="custom-playlists">{custom.map(item=><button key={item[1]} onClick={()=>{const next=custom.filter(x=>x[1]!==item[1]);C(next);store(key,next);if(active?.[1]===item[1])A(null)}}>Remove {item[0]}</button>)}</div>}<Notice>{notice}</Notice></div>}
 </aside>
}
