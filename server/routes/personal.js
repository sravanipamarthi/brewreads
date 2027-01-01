import express from 'express'
import mongoose from 'mongoose'
import User from '../models/User.js'
import Reading from '../models/Reading.js'
import {classics} from '../lib/classics.js'
import {preferences,journalInput,readingStats,editionInfo,bookmarkView} from '../lib/personal.js'
import {protect} from '../middleware/authMiddleware.js'
import {rateLimit} from '../middleware/rateLimit.js'
const router=express.Router()
router.use(protect,rateLimit({limit:120,windowMs:60000,key:req=>req.user.id}))
const getBookmark=(account,id)=>account.readingBookmarks instanceof Map?account.readingBookmarks.get(id):account.readingBookmarks?.[id]
const defaultPrefs=account=>preferences({goal:account.readingPreferences?.goal??12,genres:account.readingPreferences?.genres??[]})||{goal:12,genres:[]}
const unavailable=res=>res.status(503).json({message:'Your reading nook is temporarily unavailable. Please try again.'})
router.get('/overview',async(req,res)=>{
 try{
  const items=await Reading.find({user:req.user.id}).select('title authors progress type').lean()
  const bookmarks=[]
  for(const book of classics){
    const stored=getBookmark(req.account,book.id)
    if(!stored)continue
    const bookmark=bookmarkView(stored,await editionInfo(book.id))
    if(bookmark)bookmarks.push({id:book.id,title:book.title,authors:book.authors,...bookmark})
  }
  bookmarks.sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt))
  res.json({preferences:defaultPrefs(req.account),stats:readingStats(items),bookmarks})
 }catch{return unavailable(res)}
})
router.put('/preferences',async(req,res)=>{
 const value=preferences(req.body)
 if(!value)return res.status(400).json({message:'Choose a goal from 1–500 and up to five genres.'})
 try{
  const updated=await User.findOneAndUpdate({_id:req.user.id},{$set:{readingPreferences:value}},{new:true,runValidators:true})
  if(!updated)return res.status(404).json({message:'Account not found.'})
  res.json({preferences:defaultPrefs(updated)})
 }catch{return unavailable(res)}
})
router.get('/bookmarks/:id',async(req,res)=>{
 try{
  const info=await editionInfo(req.params.id)
  if(!info)return res.status(404).json({message:'Edition not found.'})
  res.json({bookmark:bookmarkView(getBookmark(req.account,req.params.id),info)})
 }catch{return unavailable(res)}
})
router.put('/bookmarks/:id',async(req,res)=>{
 try{
  const id=req.params.id,info=await editionInfo(id),offset=req.body?.offset
  if(!info)return res.status(404).json({message:'Edition not found.'})
  if(!Number.isSafeInteger(offset)||offset<0||offset>=info.wordCount)return res.status(400).json({message:'Invalid bookmark position.'})
  const bookmark={offset,editionVersion:info.editionVersion,updatedAt:new Date()}
  // Explicit save replaces this edition's cloud bookmark, never other editions.
  const updated=await User.findOneAndUpdate({_id:req.user.id},{$set:{['readingBookmarks.'+id]:bookmark}},{new:true,runValidators:true})
  if(!updated)return res.status(404).json({message:'Account not found.'})
  res.json({bookmark:bookmarkView(bookmark,info)})
 }catch{return unavailable(res)}
})
router.delete('/bookmarks/:id',async(req,res)=>{
 const id=req.params.id
 if(!classics.some(book=>book.id===id))return res.status(404).json({message:'Edition not found.'})
 try{
  await User.updateOne({_id:req.user.id},{$unset:{['readingBookmarks.'+id]:1}})
  res.json({message:'Cloud bookmark removed.'})
 }catch{return unavailable(res)}
})
router.patch('/journal/:id',async(req,res)=>{
 const value=journalInput(req.body)
 if(!mongoose.isValidObjectId(req.params.id)||!value)return res.status(400).json({message:'Invalid journal, favorite or rating.'})
 try{
  const reading=await Reading.findOneAndUpdate({_id:req.params.id,user:req.user.id},{$set:value},{new:true,runValidators:true})
  if(!reading)return res.status(404).json({message:'Title not found in your library.'})
  res.json({reading})
 }catch{return unavailable(res)}
})
export default router
