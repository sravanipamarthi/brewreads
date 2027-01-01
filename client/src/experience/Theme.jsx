import {createContext,useContext,useState,useEffect} from 'react'
import {FiMoon,FiSun} from 'react-icons/fi'
import {getStored,store} from './shared'
const ThemeContext=createContext(null)
export function ThemeProvider({children}){
 const [theme,Set]=useState(()=>getStored('brewreads:theme','light')==='dark'?'dark':'light')
 useEffect(()=>{store('brewreads:theme',theme);document.documentElement.dataset.theme=theme;return()=>{delete document.documentElement.dataset.theme}},[theme])
 return <ThemeContext.Provider value={{theme,toggle:()=>Set(old=>old==='dark'?'light':'dark')}}>{children}</ThemeContext.Provider>
}
export function useTheme(){return useContext(ThemeContext)}
export function ThemeToggle(){
 const {theme,toggle}=useTheme(),dark=theme==='dark'
 return <button className="theme-toggle" aria-label={dark?'Switch to light mode':'Switch to dark mode'} title={dark?'Light mode':'Dark mode'} onClick={toggle} aria-pressed={dark} type="button">{dark?<FiSun aria-hidden="true"/>:<FiMoon aria-hidden="true"/>}</button>
}
