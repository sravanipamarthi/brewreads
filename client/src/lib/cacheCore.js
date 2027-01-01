export function createCatalogCache(fetcher,{max=36,now=()=>Date.now()}={}){
 const cache=new Map(),pending=new Map()
 return async function read(path,{params={},ttl=300000,scope='public'}={}){
   const key=JSON.stringify([scope,path,Object.entries(params).sort(([a],[b])=>a.localeCompare(b))])
   const existing=cache.get(key)
   if(existing&&existing.until>now()){cache.delete(key);cache.set(key,existing);return existing.value}
   if(pending.has(key))return pending.get(key)
   const task=Promise.resolve().then(()=>fetcher(path,{params})).then(value=>{
     cache.delete(key)
     if(cache.size>=max)cache.delete(cache.keys().next().value)
     cache.set(key,{value,until:now()+ttl})
     return value
   }).finally(()=>pending.delete(key))
   pending.set(key,task)
   return task
 }
}
