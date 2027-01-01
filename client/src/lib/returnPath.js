export function authReturnPath(search){
 const next=new URLSearchParams(search).get('next')
 return ['discover','anime','manhwa'].includes(next)?'/'+next:'/'
}
