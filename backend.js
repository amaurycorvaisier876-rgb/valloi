/* Public project URL and publishable key ONLY. All access is enforced by RLS. */
window.ValloiBackend=(()=>{
 const BASE='https://exqwjrdzitoxoneehxwx.supabase.co', KEY="sb_publishable_dMHaq-hNBW1U7m15kzgSOA_HsGIx8hn", BUCKET='valloi-private';
 const slot=role=>'valloi.'+role+'.session.v1';
 function session(role){try{return JSON.parse(sessionStorage.getItem(slot(role))||'null')}catch{return null}}
 function clear(role){sessionStorage.removeItem(slot(role))}
 async function request(path,{role,method='GET',body,headers={},token,raw=false}={}){
  const access=token||session(role)?.access_token;
  const h={apikey:KEY,...headers};if(access)h.Authorization='Bearer '+access;
  if(body!==undefined&&!(body instanceof Blob)){h['Content-Type']='application/json';body=JSON.stringify(body)}
  const response=await fetch(BASE+path,{method,headers:h,body,cache:'no-store',credentials:'omit'});
  if(!response.ok){let detail;try{detail=await response.json()}catch{}throw Error(detail?.message||detail?.msg||detail?.error_description||('Erreur serveur '+response.status))}
  if(raw)return response.blob();if(response.status===204)return null;const t=await response.text();return t?JSON.parse(t):null;
 }
 async function verify(role){const s=session(role);if(!s?.access_token)throw Error('Connexion requise.');try{let user=await request('/auth/v1/user',{role});let members=await request('/rest/v1/valloi_members?select=user_id,role&user_id=eq.'+encodeURIComponent(user.id),{role});if(members?.length!==1||members[0].role!==role)throw Error('Ce compte n’a pas les droits requis.');return user}catch(e){clear(role);throw e}}
 async function login(role,email,password){clear(role);let s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(!s?.access_token)throw Error('Connexion refusée.');sessionStorage.setItem(slot(role),JSON.stringify({access_token:s.access_token}));return verify(role)}
 async function logout(role){try{if(session(role))await request('/auth/v1/logout?scope=local',{role,method:'POST'})}finally{clear(role)}}
 function table(role,name,query='',method='GET',body){return request('/rest/v1/'+name+'?'+query,{role,method,body,headers:{Prefer:'return=representation'}})}
 const path=p=>p.split('/').map(encodeURIComponent).join('/');
 async function upload(file){await verify('admin');if(!file||file.size>52428800)throw Error('Fichier trop volumineux (50 Mo maximum).');let ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8),p='media/'+crypto.randomUUID()+'.'+ext;await request('/storage/v1/object/'+BUCKET+'/'+path(p),{role:'admin',method:'POST',body:file,headers:{'Content-Type':file.type,'x-upsert':'false'}});return p}
 async function download(role,p){if(!/^media\/[a-f0-9-]+\.[a-z0-9]{1,8}$/.test(p))throw Error('Chemin invalide.');return request('/storage/v1/object/authenticated/'+BUCKET+'/'+path(p),{role,raw:true})}
 async function remove(p){await verify('admin');return request('/storage/v1/object/'+BUCKET+'/'+path(p),{role:'admin',method:'DELETE'})}
 function surprises(role){return table(role,'valloi_surprises','select=*&order=day.asc,created_at.desc')}
 async function serverDay(role){const n=await request('/rest/v1/rpc/valloi_server_day',{role,method:'POST',body:{}});if(!Number.isInteger(n)||n<0||n>25)throw Error('Date serveur indisponible');return n}
 async function changePassword(role,password){await verify(role);return request('/auth/v1/user',{role,method:'PUT',body:{password}})}
 return {session,verify,login,logout,clear,table,upload,download,remove,surprises,serverDay,changePassword};
})();