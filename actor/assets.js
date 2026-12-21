export async function loadProfile(path){
 const url=new URL(path,import.meta.url)
 const profile=await (await fetch(url)).json()
 profile.model=new URL(profile.model,url).href
 return profile
}
