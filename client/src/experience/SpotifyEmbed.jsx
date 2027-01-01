import {useEffect,useRef,useState} from 'react'

// The official controller provides playback events without inspecting the iframe
// or touching the audio stream. Fall back to the normal embed if unavailable.
let apiPromise
function spotifyAPI(){
 if(apiPromise)return apiPromise
 apiPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   const timer=setTimeout(()=>reject(new Error('Spotify API timeout')),8000)
   window.onSpotifyIframeApiReady=api=>{clearTimeout(timer);resolve(api)}
   script.src='https://open.spotify.com/embed/iframe-api/v1';script.async=true
   script.onerror=()=>{clearTimeout(timer);reject(new Error('Spotify API unavailable'))}
   document.head.appendChild(script)
 })
 return apiPromise
}
export function SpotifyEmbed({id,name,onStart}){
 const mount=useRef(null),callback=useRef(onStart),[fallback,F]=useState(false)
 useEffect(()=>{callback.current=onStart},[onStart])
 useEffect(()=>{
   let alive=true,failed=false,controller,started=false,readyTimer
   const host=mount.current
   const target=document.createElement('div')
   host.appendChild(target)
   const clean=()=>{clearTimeout(readyTimer);controller?.destroy();controller=null;host.replaceChildren()}
   const fail=()=>{if(alive&&!failed){failed=true;clean();F(true)}}
   spotifyAPI().then(api=>{
     if(!alive)return
     readyTimer=setTimeout(fail,12000)
     api.createController(target,{width:Math.max(250,host.clientWidth),height:152,uri:'spotify:playlist:'+id},c=>{
       if(!alive||failed){c.destroy();return}
       controller=c
       const start=()=>{if(alive&&!failed&&!started){started=true;callback.current()}}
       c.addListener('ready',()=>clearTimeout(readyTimer))
       c.addListener('playback_started',start)
       c.addListener('playback_update',e=>{if(e.data?.isPaused===false&&!e.data?.isBuffering)start()})
     })
   }).catch(fail)
   return()=>{alive=false;clean()}
 },[id])
 return <><div ref={mount} className="spotify-mount" hidden={fallback}/>{fallback&&<iframe title={'Spotify: '+name} src={'https://open.spotify.com/embed/playlist/'+id+'?theme=0'} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" width="100%" height={152}/>}</>
}
