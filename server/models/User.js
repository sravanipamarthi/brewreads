import mongoose from 'mongoose'
 
const userSchema = new mongoose.Schema({
  name:           { type: String, required: true },
  email:          { type: String, required: true, unique: true },
  password:       { type: String, required: true },
  tokenVersion:   { type: Number, default: 0 },
  favoriteGenres: { type: [String], default: [] },
  currentMood:    { type: String, default: '' },
  readingPreferences: {
    goal: { type: Number, default: 12, min: 1, max: 500 },
    genres: { type: [String], default: [] }
  },
  readingBookmarks: {
    type: Map,
    of: new mongoose.Schema({
      offset: {type:Number, required:true, min:0},
      editionVersion: {type:String, required:true},
      updatedAt: {type:Date, required:true}
    }, {_id:false}),
    default: () => ({})
  }
}, { timestamps: true })
 
export default mongoose.model('User', userSchema)