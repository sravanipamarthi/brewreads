export function libraryView(items,{kind='books',filter='all',query='',sort='recent'}={}){
 const term=query.trim().toLowerCase()
 return items.filter(item=>{
   const state=kind==='books'?(item.progress===100?'completed':item.progress>0?'in-progress':'planned'):item.status
   const text=[item.title,...(item.authors||[])].join(' ').toLowerCase()
   return (filter==='all'||(filter==='favorites'?!!item.favorite:state===filter))&&text.includes(term)
 }).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):new Date(b.updatedAt||b.savedAt||0)-new Date(a.updatedAt||a.savedAt||0))
}
