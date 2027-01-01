import express from 'express'
import axios from 'axios'
import {rateLimit} from '../middleware/rateLimit.js'

const router=express.Router()
const radiusChoices=new Set([3000,8000,15000])
const cache=new Map(),pending=new Map()
let day='',calls=0
const clean=(value,max=250)=>typeof value==='string'?value.trim().slice(0,max):''
const coord=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max
const rounded=n=>Math.round(n*100)/100
export function validateCafeSearch(body){
  if(!body||!radiusChoices.has(body.radius))return null
  if(body.area!==undefined){
    if(typeof body.area!=='string')return null
    const area=body.area.trim().replace(/\s+/g,' ')
    if(area.length<2||area.length>100||body.lat!==undefined||body.lon!==undefined)return null
    return {area,radius:body.radius}
  }
  if(!coord(body.lat,-90,90)||!coord(body.lon,-180,180))return null
  return {lat:rounded(body.lat),lon:rounded(body.lon),radius:body.radius}
}
export function cafeResults(data){
  const seen=new Set()
  return (Array.isArray(data?.features)?data.features:[]).flatMap(feature=>{
    const p=feature?.properties
    if(!p||!clean(p.name,150)||!coord(p.lat,-90,90)||!coord(p.lon,-180,180))return []
    const id=clean(p.place_id,250)
    if(!id||seen.has(id))return []
    seen.add(id)
    const cats=Array.isArray(p.categories)?p.categories:[]
    return [{id,name:clean(p.name,150),address:clean(p.formatted)||clean([p.street,p.city,p.state,p.country].filter(x=>typeof x==='string').join(', '))||'Address not listed',lat:p.lat,lon:p.lon,distance:Number.isFinite(p.distance)&&p.distance>=0?Math.round(p.distance):null,wifi:cats.includes('internet_access.free')?'Free Wi-Fi listed':cats.includes('internet_access')?'Wi-Fi listed':null}]
  }).slice(0,20)
}
async function provider(path,params){
  const today=new Date().toISOString().slice(0,10)
  if(day!==today){day=today;calls=0}
  // A conservative per-instance cap, well below the provider's free quota.
  if(calls>=300)throw Object.assign(new Error('Daily limit'),{status:429})
  calls++
  const {data}=await axios.get('https://api.geoapify.com/'+path,{params:{...params,apiKey:process.env.GEOAPIFY_API_KEY},timeout:9000,maxContentLength:1000000})
  return data
}
async function lookup(input){
  let {lat,lon,area,radius}=input
  let label='your approximate area'
  if(area){
    const data=await provider('v1/geocode/search',{text:area,format:'json',limit:5,lang:'en'})
    const result=data?.results?.find(x=>['city','postcode','district','suburb','county','state','village','town','municipality','locality'].includes(x.result_type)&&coord(x.lat,-90,90)&&coord(x.lon,-180,180))
    if(!result)throw Object.assign(new Error('Area not found'),{status:404})
    lat=rounded(result.lat);lon=rounded(result.lon);label=clean(result.formatted)||area
  }
  const data=await provider('v2/places',{categories:'catering.cafe',filter:'circle:'+lon+','+lat+','+radius,bias:'proximity:'+lon+','+lat,limit:20,lang:'en'})
  if(!Array.isArray(data?.features))throw new Error('Unexpected places response')
  return {cafes:cafeResults(data),label,radius}
}
router.get('/status',(req,res)=>res.json({enabled:!!process.env.GEOAPIFY_API_KEY}))
router.post('/nearby',rateLimit({limit:10,windowMs:60000}),async(req,res)=>{
  const input=validateCafeSearch(req.body)
  if(!input)return res.status(400).json({message:'Choose a valid search area and radius.'})
  if(!process.env.GEOAPIFY_API_KEY)return res.status(503).json({message:'Live café search is not configured yet. You can still browse cafés in Maps.'})
  const key=JSON.stringify(input.area?{...input,area:input.area.toLowerCase()}:input)
  const cached=cache.get(key)
  if(cached?.until>Date.now())return res.json(cached.body)
  try{
    let task=pending.get(key)
    if(!task){
      if(pending.size>=5)return res.status(429).json({message:'Café search is busy. Try Maps or try again shortly.'})
      task=lookup(input).then(body=>{
        if(cache.size>=100)cache.delete(cache.keys().next().value)
        cache.set(key,{until:Date.now()+15*60*1000,body});return body
      }).finally(()=>pending.delete(key))
      pending.set(key,task)
    }
    res.json(await task)
  }catch(err){
    const status=err.status===404?404:err.status===429||err.response?.status===429?429:503
    res.status(status).json({message:status===404?'We could not identify that city or postal code. Include the region and country.':status===429?'The café directory is busy or has reached its limit. Try Maps instead.':'The café directory is temporarily unavailable. Try Maps instead.'})
  }
})
export default router
