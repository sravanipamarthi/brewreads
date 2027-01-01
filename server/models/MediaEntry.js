import mongoose from 'mongoose'
const schema=new mongoose.Schema({
 user:{type:mongoose.Schema.Types.ObjectId,required:true,index:true},
 kind:{type:String,enum:['anime','manhwa'],required:true},
 externalId:{type:Number,required:true},title:{type:String,required:true,maxlength:300},
 image:{type:String,default:null},url:{type:String,required:true},
 total:{type:Number,default:null},progress:{type:Number,default:0,min:0,max:100000},
 status:{type:String,enum:['planned','in-progress','completed'],default:'planned'}
},{timestamps:true})
schema.index({user:1,kind:1,externalId:1},{unique:true})
export default mongoose.model('MediaEntry',schema)
