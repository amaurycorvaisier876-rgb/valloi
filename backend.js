/* Public project URL and publishable key ONLY. All access is enforced by RLS. */
window.ValloiBackend=(()=>{
 const BASE='https://exqwjrdzitoxoneehxwx.supabase.co', KEY="sb_publishable_dMHaq-hNBW1U7m15kzgSOA_HsGIx8hn", BUCKET='valloi-private';

 const slot=role=>'valloi.'+role+'.session.v2', oldSlot=role=>'valloi.'+role+'.session.v1';
 const oauthSlot='valloi.google.pkce.v1';
 const pending={},memory={};
 function read(store,key){try{return JSON.parse(store.getItem(key)||'null')}catch{return null}}
 function session(role){if(!role)return null;return read(localStorage,slot(role))||read(sessionStorage,slot(role))||read(sessionStorage,oldSlot(role))||memory[role]||null}
 function remembered(role){return !!read(localStorage,slot(role))}
 function clear(role){delete memory[role];for(let store of [localStorage,sessionStorage])for(let key of [slot(role),oldSlot(role)])try{store.removeItem(key)}catch{}}
 function expiry(s){if(Number.isFinite(s.expires_at))return s.expires_at;try{let part=s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(part)).exp||0}catch{return 0}}
 function persist(role,s,remember){let safe={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600)};if(!safe.access_token||!safe.refresh_token)throw Error('Session incomplète.');let target=remember?localStorage:sessionStorage,other=remember?sessionStorage:localStorage;try{target.setItem(slot(role),JSON.stringify(safe));delete memory[role];other.removeItem(slot(role));sessionStorage.removeItem(oldSlot(role))}catch{try{sessionStorage.setItem(slot(role),JSON.stringify(safe));delete memory[role]}catch{memory[role]=safe}}return safe}
 async function transport(path,{method='GET',body,headers={},token,raw=false}={}){
  const h={apikey:KEY,...headers};if(token)h.Authorization='Bearer '+token;
  if(body!==undefined&&!(body instanceof Blob)){h['Content-Type']='application/json';body=JSON.stringify(body)}
  let response;try{response=await fetch(BASE+path,{method,headers:h,body,cache:'no-store',credentials:'omit'})}catch{let e=Error('Connexion au serveur indisponible. Réessaie sans effacer ta session.');e.network=true;throw e}
  if(!response.ok){let detail;try{detail=await response.json()}catch{}let e=Error(detail?.message||detail?.msg||detail?.error_description||('Erreur serveur '+response.status));e.status=response.status;e.code=detail?.code||detail?.error_code;throw e}
  if(raw)return response.blob();if(response.status===204)return null;const t=await response.text();return t?JSON.parse(t):null;
 }
 function tokenValid(s){return !!s?.access_token&&expiry(s)>Math.floor(Date.now()/1000)+75}
 async function refresh(role,force=false,failedToken=null){
  if(pending[role])return pending[role];
  async function run(){let s=session(role);if(!s?.access_token)throw Error('Connexion requise.');if(tokenValid(s)&&(!force||(failedToken&&s.access_token!==failedToken)))return s;
   if(!s.refresh_token){if(!force&&expiry(s)>Math.floor(Date.now()/1000))return s;clear(role);throw Error('Ancienne session expirée. Connecte-toi une dernière fois.')}
   let remember=remembered(role),old=s.refresh_token;
   try{let next=await transport('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:old}});let current=session(role);if(!current||current.refresh_token!==old){if(current&&tokenValid(current))return current;throw Error('La session a changé.')}return persist(role,next,remember)}
   catch(e){let latest=session(role);if(latest?.refresh_token&&latest.refresh_token!==old&&tokenValid(latest))return latest;if(!e.network&&(e.status===400||e.status===401)&&latest?.refresh_token===old){clear(role);throw Error('Session expirée ou révoquée. Reconnecte-toi.')}throw e}
  }
  let job=typeof navigator!=='undefined'&&navigator.locks?.request?navigator.locks.request('valloi-auth-'+role,run):run();
  pending[role]=Promise.resolve(job).finally(()=>{delete pending[role]});return pending[role];
 }
 async function request(path,{role,method='GET',body,headers={},token,raw=false}={}){
  let access=token;if(role&&!access){let s=session(role);if(!s)throw Error('Connexion requise.');access=(await refresh(role)).access_token}
  try{return await transport(path,{method,body,headers,token:access,raw})}
  catch(e){if(role&&e.status===401){let next=await refresh(role,true,access);return transport(path,{method,body,headers,token:next.access_token,raw})}throw e}
 }
 async function verify(role){if(!session(role)?.access_token)throw Error('Connexion requise.');let user=await request('/auth/v1/user',{role});let members=await request('/rest/v1/valloi_members?select=user_id,role&user_id=eq.'+encodeURIComponent(user.id),{role});if(members?.length!==1||members[0].role!==role){clear(role);throw Error('Ce compte n’a pas les droits requis.')}return user}
 async function login(role,email,password,remember=true){clear(role);let s=await transport('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});persist(role,s,remember);return verify(role)}
 async function loginPrivate(email,password,remember=true){
 const s=await transport('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
 if(!s?.access_token||!s?.refresh_token)throw Error('Session incomplète.');
 const user=await transport('/auth/v1/user',{token:s.access_token});
 if(!user?.id)throw Error('Compte non reconnu.');
 const rows=await transport('/rest/v1/valloi_members?select=user_id,role&user_id=eq.'+encodeURIComponent(user.id),{token:s.access_token});
 const role=rows?.length===1&&rows[0].user_id===user.id?rows[0].role:null;
 if(!['admin','player'].includes(role)){try{await transport('/auth/v1/logout?scope=local',{method:'POST',token:s.access_token})}catch{}throw Error('Ce compte n’est pas autorisé dans Valloi.')}
 persist(role,s,remember);return {role,user};
 }
 function b64url(bytes){let s='';for(let b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
 async function loginGoogle(redirectTo=location.origin+location.pathname,remember=true){
  if(!crypto?.subtle||!crypto?.getRandomValues)throw Error('Connexion Google indisponible sur ce navigateur.');
  const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);const verifier=b64url(bytes),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)),challenge=b64url(new Uint8Array(digest));
  const target=new URL(redirectTo,location.href);if(target.origin!==location.origin||target.pathname!==location.pathname)throw Error('Adresse de retour invalide.');
  try{sessionStorage.setItem(oauthSlot,JSON.stringify({verifier,remember:!!remember,redirectTo:target.origin+target.pathname,started:Date.now()}))}catch{throw Error('Active le stockage de session du navigateur pour te connecter.')}
  const url=new URL(BASE+'/auth/v1/authorize');url.searchParams.set('provider','google');url.searchParams.set('redirect_to',target.href);url.searchParams.set('prompt','select_account');url.searchParams.set('code_challenge',challenge);url.searchParams.set('code_challenge_method','s256');location.assign(url.href)
 }
 async function completeGoogleLogin(code){
  let flow;try{flow=JSON.parse(sessionStorage.getItem(oauthSlot)||'null')}catch{}
  if(!flow?.verifier||Date.now()-flow.started>10*60*1000){try{sessionStorage.removeItem(oauthSlot)}catch{}throw Error('Connexion Google expirée. Relance-la.')}
  if(flow.redirectTo!==location.origin+location.pathname)throw Error('Le retour Google ne correspond pas à cette page. Relance la connexion.');
  try{
   const s=await transport('/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:code,code_verifier:flow.verifier}});
   if(!s?.access_token||!s?.refresh_token)throw Error('Session Google incomplète.');
   const user=await transport('/auth/v1/user',{token:s.access_token});if(!user?.id)throw Error('Compte Google non reconnu.');
   if(!(user.app_metadata?.providers||[]).includes('google'))throw Error('Connecte-toi avec Google.');
   const rows=await transport('/rest/v1/valloi_members?select=user_id,role&user_id=eq.'+encodeURIComponent(user.id),{token:s.access_token});
   const role=rows?.length===1&&rows[0].user_id===user.id?rows[0].role:null;
   if(!['admin','player'].includes(role)){try{await transport('/auth/v1/logout?scope=local',{method:'POST',token:s.access_token})}catch{}throw Error('Cette adresse Google ne fait pas partie des deux comptes Valloi autorisés.')}
   clear('admin');clear('player');persist(role,s,flow.remember);return {role,user}
  }finally{try{sessionStorage.removeItem(oauthSlot)}catch{}}
 }
 async function logout(role){try{if(session(role))await request('/auth/v1/logout?scope=local',{role,method:'POST'})}finally{clear(role)}}
 function table(role,name,query='',method='GET',body){return request('/rest/v1/'+name+'?'+query,{role,method,body,headers:{Prefer:'return=representation'}})}
 const path=p=>p.split('/').map(encodeURIComponent).join('/');
 async function upload(file){await verify('admin');if(!file||file.size>52428800)throw Error('Fichier trop volumineux (50 Mo maximum).');let ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8),p='media/'+crypto.randomUUID()+'.'+ext;await request('/storage/v1/object/'+BUCKET+'/'+path(p),{role:'admin',method:'POST',body:file,headers:{'Content-Type':file.type,'x-upsert':'false'}});return p}
 async function download(role,p){if(!/^media\/[a-f0-9-]+\.[a-z0-9]{1,8}$/.test(p))throw Error('Chemin invalide.');return request('/storage/v1/object/authenticated/'+BUCKET+'/'+path(p),{role,raw:true})}
 async function remove(p){await verify('admin');return request('/storage/v1/object/'+BUCKET+'/'+path(p),{role:'admin',method:'DELETE'})}
 function surprises(role){return table(role,'valloi_surprises','select=*&order=day.asc,created_at.desc')}
 async function serverDay(role){const n=await request('/rest/v1/rpc/valloi_server_day',{role,method:'POST',body:{}});if(!Number.isInteger(n)||n<0||n>25)throw Error('Date serveur indisponible');return n}
 async function changePassword(role,password){await verify(role);return request('/auth/v1/user',{role,method:'PUT',body:{password}})}
 return {session,remembered,verify,login,loginPrivate,loginGoogle,completeGoogleLogin,logout,clear,table,upload,download,remove,surprises,serverDay,changePassword};
})();
