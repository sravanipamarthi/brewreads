import {createContext,useContext,useEffect,useState} from 'react'
import {FiCheck,FiCoffee} from 'react-icons/fi'
import {profiles,moodProfile} from './moodProfiles'
import {useAuth} from '../context/AuthContext'
const MoodContext=createContext(null)
export function MoodProvider({children}){
 const {user}=useAuth()
 const [selection,setSelection]=useState(null),[request,setRequest]=useState(0)
 // Guest selection can survive sign-in. Signed-in choices do not cross account boundaries.
 const [lastUser,setLastUser]=useState(user?.id)
 useEffect(()=>{if(lastUser&&lastUser!==user?.id){setSelection(null)}setLastUser(user?.id)},[user?.id,lastUser])
 const choose=id=>setSelection(moodProfile(id)?id:null)
 return <MoodContext.Provider value={{selection,choose,listenRequest:request,openListening:()=>setRequest(v=>v+1)}}>{children}</MoodContext.Provider>
}
export const useMood=()=>useContext(MoodContext)
export function MoodChoices({compact=false,onChange}){
 const {selection,choose}=useMood()
 return <div className={'mood-grid mood-choices'+(compact?' compact':'')} role="group" aria-label="Choose a reading atmosphere">{Object.entries(profiles).map(([id,p])=><button key={id} type="button" className={'mood-tile '+(selection===id?'selected':'')} aria-pressed={selection===id} onClick={()=>{onChange?.();choose(selection===id?null:id)}}><strong>{p.title}</strong>{!compact&&<span>{p.detail}</span>}{selection===id&&<FiCheck className="mood-check" aria-hidden="true"/>}</button>)}</div>
}
export function Atmosphere({id,onClear}){
 const {choose,openListening}=useMood(),p=moodProfile(id)
 if(!p)return null
 return <div className="mood-atmosphere"><div><FiCoffee aria-hidden="true"/><strong>{p.room}</strong><p>{p.detail}. Your reader backdrop and listening suggestions follow this choice.</p></div><div className="button-row"><button type="button" className="button secondary small" onClick={openListening}>Suggested playlist</button><button type="button" className="text-button" onClick={()=>{onClear?.();choose(null)}}>Clear atmosphere</button></div></div>
}
