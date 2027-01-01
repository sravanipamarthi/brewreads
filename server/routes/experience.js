import express from 'express'
import axios from 'axios'
import mongoose from 'mongoose'
import {classics,readClassic} from '../lib/classics.js'
import {protect} from '../middleware/authMiddleware.js'
import {rateLimit} from '../middleware/rateLimit.js'
import MediaEntry from '../models/MediaEntry.js'
const router=express.Router()
const safeHttps=value=>{try{const u=new URL(value);return u.protocol==='https:'&&String(value).length<=2000?u.href:null}catch{return null}}
router.get('/classics',(req,res)=>res.json({books:classics}))
router.get('/classics/:id',rateLimit({limit:20}),async(req,res)=>{
 try{const edition=await readClassic(req.params.id);if(!edition)return res.status(404).json({message:'Edition not in the verified collection.'});res.json(edition)}
 catch{return res.status(503).json({message:'The book archive is temporarily unavailable. Please try again.'})}
})
const genres=new Set(['1','2','4','8','10','14','22','24','36'])
const cache=new Map()
let nextRequest=0
export function mediaQuery(kind,query){
 const {q='',genre='',status='',order='popularity',page='1'}=query
 if(!['anime','manhwa'].includes(kind)||typeof q!=='string'||q.length>100||typeof genre!=='string'||(genre&&!genres.has(genre))||!['','airing','publishing','complete','upcoming'].includes(status)||!['popularity','score','title','start_date'].includes(order)||!/^\d{1,2}$/.test(page)||+page<1||+page>50)return null
 const params={sfw:true,limit:18,page:+page,order_by:order,sort:['popularity','title'].includes(order)?'asc':'desc'}
 if(q.trim())params.q=q.trim()
 if(genre)params.genres=genre
 if(status)params.status=status
 if(kind==='manhwa')params.type='manhwa'
 return params
}
router.get('/media/:kind',protect,rateLimit({limit:20,key:req=>req.user.id}),async(req,res)=>{
 const kind=req.params.kind,params=mediaQuery(kind,req.query)
 if(!params)return res.status(400).json({message:'Invalid catalog filters.'})
 const path=kind==='anime'?'anime':'manga',key=JSON.stringify([path,params])
 try{
  if(cache.has(key)&&cache.get(key).until>Date.now())return res.json(cache.get(key).body)
  const now=Date.now(),slot=Math.max(now,nextRequest);if(slot-now>3000)return res.status(429).json({message:'Catalog busy. Try again shortly.'});nextRequest=slot+1100
  if(slot>now)await new Promise(r=>setTimeout(r,slot-now))
  const {data}=await axios.get('https://api.jikan.moe/v4/'+path,{params,timeout:9000,maxContentLength:1500000})
  const entries=(data.data||[]).filter(x=>Number.isInteger(x.mal_id)&&x.title&&safeHttps(x.url)&&(kind!=='manhwa'||x.type==='Manhwa')).map(x=>({kind,externalId:x.mal_id,title:x.title_english||x.title,image:safeHttps(x.images?.jpg?.large_image_url),url:safeHttps(x.url),description:(x.synopsis||'').slice(0,600),genres:(x.genres||[]).map(g=>g.name),score:x.score,status:x.status,total:(kind==='anime'?x.episodes:x.chapters)||null}))
  const body={entries,hasNext:!!data.pagination?.has_next_page}
  if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{until:Date.now()+300000,body});res.json(body)
 }catch{return res.status(503).json({message:'The media catalog is temporarily unavailable.'})}
})
router.get('/list',protect,async(req,res)=>{try{res.json({entries:await MediaEntry.find({user:req.user.id}).sort({updatedAt:-1})})}catch{res.status(503).json({message:'Could not load your list.'})}})
router.post('/list',protect,async(req,res)=>{
 const {kind,externalId,title,image,total}=req.body||{}
 if(!['anime','manhwa'].includes(kind)||!Number.isSafeInteger(externalId)||externalId<1||typeof title!=='string'||!title.trim()||title.length>300||(total!=null&&(!Number.isSafeInteger(total)||total<1||total>100000)))return res.status(400).json({message:'Invalid entry.'})
 try{const entry=await MediaEntry.findOneAndUpdate({user:req.user.id,kind,externalId},{$setOnInsert:{title:title.trim(),image:safeHttps(image),url:'https://myanimelist.net/'+(kind==='anime'?'anime':'manga')+'/'+externalId,total:total??null}},{upsert:true,new:true,setDefaultsOnInsert:true});res.json({entry})}catch{res.status(503).json({message:'Could not save entry.'})}
})
router.patch('/list/:id',protect,async(req,res)=>{
 const {progress,status}=req.body||{}
 if(!mongoose.isValidObjectId(req.params.id)||!Number.isSafeInteger(progress)||progress<0||progress>100000||!['planned','in-progress','completed'].includes(status))return res.status(400).json({message:'Invalid progress.'})
 try{const filter={_id:req.params.id,user:req.user.id,$or:[{total:null},{total:{$gte:progress}}]};const entry=await MediaEntry.findOneAndUpdate(filter,{$set:{progress,status}},{new:true});if(!entry)return res.status(404).json({message:'Entry not found or progress exceeds total.'});res.json({entry})}catch{res.status(503).json({message:'Could not update progress.'})}
})
router.delete('/list/:id',protect,async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid entry.'})
 try{const result=await MediaEntry.findOneAndDelete({_id:req.params.id,user:req.user.id});res.status(result?200:404).json({message:result?'Removed.':'Entry not found.'})}catch{res.status(503).json({message:'Could not remove entry.'})}
})
export default router
