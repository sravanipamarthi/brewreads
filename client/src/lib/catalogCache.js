import {api} from './api'

// In-memory only. Cache public editions and non-personal catalog metadata,
// never account, library, recommendation or mutation responses.
import {createCatalogCache} from './cacheCore.js'
const read=createCatalogCache((path,config)=>api.get(path,config))
export function getCatalog(path,params={}){
 const isPublic=/^\/experience\/classics(?:\/\d+)?$/.test(path)||path==='/cafes/status'
 if(!isPublic&&!['/books/search','/experience/media/anime','/experience/media/manhwa'].includes(path))return api.get(path,{params})
 return read(path,{params,scope:isPublic?'public':sessionStorage.getItem('token')||'signed-out',ttl:path.startsWith('/experience/classics')?1800000:300000})
}
