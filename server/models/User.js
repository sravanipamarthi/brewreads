import mongoose from 'mongoose'
 
const userSchema = new mongoose.Schema({
  name:           { type: String, required: true },
  email:          { type: String, required: true, unique: true },
  password:       { type: String, required: true },
  tokenVersion:   { type: Number, default: 0 },
  favoriteGenres: { type: [String], default: [] },
  currentMood:    { type: String, default: '' }
}, { timestamps: true })
 
export default mongoose.model('User', userSchema)