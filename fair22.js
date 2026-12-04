/* Valloi 0.23.0 · Jour 22 · fête foraine accessible au pointeur */
(()=>{
 'use strict';
 const ATTRACTIONS=[
  {id:'claw',name:'Attrape-peluches',icon:'🧸',kind:'timing',text:'La pince glisse au-dessus des peluches. Arrête-la dans la lumière dorée.'},
  {id:'ducks',name:'Pêche aux canards',icon:'🦆',kind:'target',text:'Retrouve le canard qui porte l’étoile et attrape-le.'},
  {id:'rings',name:'Lancer d’anneaux',icon:'⭕',kind:'target',text:'Choisis le piquet décoré du ruban rouge.'},
  {id:'knockdown',name:'Chamboule-tout',icon:'🎯',kind:'target',text:'Vise la pile marquée d’un flocon et renverse-la avec une balle souple.'},
  {id:'pony',name:'Course des petits chevaux',icon:'🐴',kind:'timing',text:'Fais avancer ton cheval quand le fanion touche la zone lumineuse.'},
  {id:'memory',name:'Mémoire lumineuse',icon:'💡',kind:'memory',text:'Observe les couleurs puis reproduis leur suite, une touche après l’autre.'},
  {id:'balloons',name:'Ballons colorés',icon:'🎈',kind:'target',text:'Éclate uniquement les ballons de la couleur demandée.'},
  {id:'maze',name:'Labyrinthe des miroirs',icon:'🪞',kind:'maze',text:'Guide le petit reflet jusqu’à la lanterne de sortie.'},
  {id:'bumper',name:'Autos tamponneuses',icon:'🚗',kind:'drive',text:'Conduis ta voiture sur les trois étoiles, une direction par pression.'},
  {id:'lanterns',name:'Puzzle des lanternes',icon:'🏮',kind:'lights',text:'Allume toutes les lanternes pour révéler le motif.'}
 ];
 const LEVELS={1:{name:'Facile',attractions:3,tickets:3,reward:25,ids:['claw','ducks','rings']},2:{name:'Normale',attractions:5,tickets:5,reward:35,ids:['claw','ducks','rings','knockdown','pony']},3:{name:'Difficile',attractions:8,tickets:8,reward:45,ids:['claw','ducks','rings','knockdown','pony','memory','balloons','maze']}};
 const COLORS=['#ff7789','#72d7c2','#f6d16c','#92a9ff'];
 let session=null,animation=0,hint=false,fairAudio=null,audioTimers=[];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const button=(label,fn,cls='')=>{let b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
 const box=()=>el('div',undefined,'fair22');
 const cfg=()=>typeof config==='function'?(config('construction','fair22_settings')||{}):{};
 const num=(key,fallback,min,max)=>{let n=Number(cfg()[key]);return clamp(Math.round(Number.isFinite(n)?n:fallback),min,max)};
 const difficultyConfig=d=>{
  let l=LEVELS[d],suffix=d===1?'easy':d===2?'normal':'hard';
  let attractions=Math.min(l.attractions,num(suffix+'Attractions',l.attractions,1,l.attractions));return {attractions,tickets:Math.min(attractions,l.tickets,num(suffix+'Tickets',l.tickets,1,l.tickets)),reward:num(suffix+'Reward',l.reward,0,100)};
 };
 const attractionEnabled=id=>cfg()['attraction_'+id]!==false;
 function data(){
  if(!state.fair22||typeof state.fair22!=='object'||Array.isArray(state.fair22))state.fair22={run:null,tickets:0,records:{},history:[],collection:[],photos:[],unlocked:false,played:[]};
  let d=state.fair22;
  d.tickets=clamp(Math.floor(Number(d.tickets)||0),0,9999);
  for(let k of ['records'])if(!d[k]||typeof d[k]!=='object'||Array.isArray(d[k]))d[k]={};
  for(let k of ['history','collection','photos','played'])if(!Array.isArray(d[k]))d[k]=[];
  d.collection=[...new Set(d.collection.filter(x=>['Peluche de Valloi','Lanterne de la fête','Peluche ours','Peluche lapin','Peluche renard','Peluche dragon','Peluche licorne','Boule à neige','Miniature de grande roue','Miniature de carrousel'].includes(x)))].slice(0,40);
  d.photos=d.photos.slice(-20);d.history=d.history.filter(x=>x&&Number.isInteger(x.difficulty)&&x.difficulty>=1&&x.difficulty<=3).slice(-30);
  d.played=[...new Set(d.played.filter(id=>ATTRACTIONS.some(a=>a.id===id)))];
  if(d.run&&!validRun(d.run))d.run=null;
  return d;
 }
 function validRun(r){return r&&[1,2,3].includes(r.difficulty)&&Number.isInteger(r.index)&&r.index>=0&&r.index<=10&&Array.isArray(r.ids)&&r.ids.length<=10&&r.ids.every(id=>ATTRACTIONS.some(a=>a.id===id))&&Array.isArray(r.won)&&r.won.every(id=>r.ids.includes(id))&&Number.isInteger(r.score)&&r.score>=0}
 function persist(){if(typeof commitLife==='function')commitLife();else if(typeof save==='function')save()}
 function show(title,node){panel(title,node)}
 function festivalArt(canvas,attraction,phase=0){
  let g=canvas.getContext('2d');canvas.width=480;canvas.height=148;g.imageSmoothingEnabled=false;
  let r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  let sky=g.createLinearGradient(0,0,0,148);sky.addColorStop(0,'#1b3857');sky.addColorStop(1,'#597b91');g.fillStyle=sky;g.fillRect(0,0,480,148);
  r(0,112,480,36,'#edf2e8');r(0,132,480,16,'#c7d7d4');
  for(let i=0;i<34;i++){let x=(i*67+13)%480,y=(i*37+7)%107;r(x,y,2,2,i%5===0?'#ffe9a7':'#ffffffb0')}
  for(let i=0;i<20;i++){let x=i*25+8,y=17+Math.sin(i*.65+phase)*5;r(x,y,2,2,['#ed748a','#f7cf73','#83d9c2'][i%3]);if(i%2===0){g.fillStyle='#ffdc8a44';g.beginPath();g.arc(x,y,7,0,7);g.fill()}}
  r(24,64,118,54,'#884c62');r(32,48,102,17,'#a85e70');r(39,44,88,10,'#f1c778');
  g.fillStyle='#f8e6bf';g.font='12px Georgia';g.textAlign='center';g.fillText(attraction?.name||'La fête des lumières',83,83);
  r(352,58,66,59,'#784959');r(345,50,80,13,'#c67a7b');for(let i=0;i<4;i++){r(354+i*19,71,7,8,COLORS[i])}
  if(attraction){
   let id=attraction.id;
   if(id==='ducks'){r(354,98,63,13,'#4e9eaa');for(let i=0;i<3;i++){let x=363+i*19;r(x,91,9,7,'#f3d16f');r(x+6,89,5,5,'#f3d16f');r(x+10,91,4,2,'#de875e');r(x+7,89,2,2,'#243b50')}}
   else if(id==='rings'){for(let i=0;i<3;i++){let x=365+i*19;r(x,100,3,14,'#e9c779');g.strokeStyle=COLORS[i];g.lineWidth=2;g.beginPath();g.ellipse(x+1,99,7,3,0,0,7);g.stroke()}}
   else if(id==='knockdown'){for(let i=0;i<3;i++){r(365+i*18,101,13,9,['#d87078','#e6c46f','#79b6a4'][i]);if(i<2)r(374+i*9,91,13,9,'#f0d7b6')}r(389,82,13,9,'#c08caa')}
   else if(id==='pony'){r(354,103,63,8,'#8e6949');r(402,76,3,28,'#efddba');r(405,76,11,7,'#6bc39a');r(367,91,15,8,'#b67a79');r(374,87,7,7,'#b67a79');r(369,99,3,7,'#493f4a');r(378,99,3,7,'#493f4a')}
   else if(id==='memory'){for(let i=0;i<4;i++){r(360+(i%2)*26,83+Math.floor(i/2)*15,18,11,COLORS[i]);r(366+(i%2)*26,86+Math.floor(i/2)*15,4,3,'#fff2c5')}}
   else if(id==='balloons'){for(let i=0;i<3;i++){let x=365+i*19,y=82+(i%2)*6;g.fillStyle=COLORS[i];g.beginPath();g.arc(x,y,7,0,7);g.fill();r(x-1,y+7,2,10,'#f3dfb9')}}
   else if(id==='maze'){r(357,81,4,27,'#f2dfb6');r(357,81,45,4,'#f2dfb6');r(399,81,4,13,'#f2dfb6');r(372,94,31,4,'#f2dfb6');r(372,94,4,14,'#f2dfb6');r(390,102,13,4,'#f2dfb6');r(402,99,5,5,'#ffec9d')}
   else if(id==='bumper'){g.strokeStyle='#e7cf9f';g.lineWidth=2;g.strokeRect(356,82,58,26);for(let i=0;i<3;i++){r(362+i*18,89+(i%2)*9,12,8,COLORS[i]);r(365+i*18,86+(i%2)*9,6,4,'#f5e8ce')}}
   else if(id==='lanterns'){for(let i=0;i<3;i++){r(365+i*19,84,11,19,i<2?'#ffdf8a':'#5f6570');r(368+i*19,88,5,11,i<2?'#fff0ad':'#353f50');r(369+i*19,80,3,4,'#e8c77d')}}
   else if(id==='claw'){r(360,80,52,29,'#55768b');r(365,84,42,18,'#233d53');r(380,84,2,10,'#e7d5b6');r(376,93,9,4,'#e7d5b6');r(372,99,12,6,'#d8879c');r(389,99,12,6,'#d9b469')}
  }
  r(455,35,3,78,'#715b52');r(442,31,29,4,'#ecd18e');r(448,21,17,13,'#ffe99f');
  g.fillStyle='#ffedb9';g.font='10px system-ui';g.fillText('VALLOI · HIVER',240,138);
 }
 function stop(){if(animation){cancelAnimationFrame(animation);animation=0}for(let t of audioTimers)clearTimeout(t);audioTimers=[];try{fairAudio?.close()}catch{}fairAudio=null;session=null}
 function chime(){try{let C=window.AudioContext||window.webkitAudioContext;if(!C||prefs?.musicOn===false)return;if(!fairAudio)fairAudio=new C();fairAudio.resume();[72,76,79,84].forEach((n,i)=>audioTimers.push(setTimeout(()=>{if(!fairAudio)return;let o=fairAudio.createOscillator(),g=fairAudio.createGain(),t=fairAudio.currentTime;o.type='sine';o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(fairAudio.destination);o.start(t);o.stop(t+.24)},i*95)))}catch{}}
 function newSession(id,r){return {id,step:0,score:0,target:id==='ducks'||id==='balloons'?2:id==='rings'||id==='knockdown'?1:(r.seed+r.index*7)%3,sequence:Array.from({length:3+(r.difficulty>1?1:0)},(_,i)=>((r.seed>>i)%4+i+r.index)%4),maze:0,drive:0,lights:[true,false,true],tick:0,done:false}}
 const MAZE_ROUTE=['right','down','right','up'],DRIVE_ROUTE=['right','right','down','left','down','right'];
 const targetHit=(id,index)=>index===(id==='ducks'||id==='balloons'?2:id==='rings'||id==='knockdown'?1:0);
 const timingHit=(tick,target)=>((tick%3)+3)%3===target%3;
 const sequenceHit=(sequence,index,input)=>sequence[index]===input;
 const routeHit=(route,index,direction)=>route[index]===direction;
 const lanternsSolved=(lights,target=[true,true,false])=>lights.every((v,i)=>v===target[i]);
 const rewardStep=(difficulty,awarded)=>{let total=difficultyConfig(difficulty).reward,old=clamp(Number(awarded)||0,0,100);return {total:Math.max(old,total),delta:Math.max(0,total-old)}};
 function simulateAttraction(id,seed=23){let a=ATTRACTIONS.find(x=>x.id===id);if(!a)return {complete:false,score:0};let s=newSession(id,{difficulty:3,seed,index:0});let complete=a.kind==='timing'?timingHit(s.target,s.target):a.kind==='target'?targetHit(id,s.target):a.kind==='memory'?s.sequence.every((x,i)=>sequenceHit(s.sequence,i,x)):id==='maze'?MAZE_ROUTE.every((x,i)=>routeHit(MAZE_ROUTE,i,x)):id==='bumper'?DRIVE_ROUTE.every((x,i)=>routeHit(DRIVE_ROUTE,i,x)):a.kind==='lights'?lanternsSolved([true,true,false]):false;return {complete,score:complete?120:0,ticket:complete?1:0}}
 function grantSouvenirs(d,s=state){s.inv=s.inv&&typeof s.inv==='object'?s.inv:{};s.magic22=s.magic22&&typeof s.magic22==='object'?s.magic22:{};let awarded=[];for(let [name,key] of [['Peluche de Valloi','fairPlush'],['Lanterne de la fête','fairLantern']])if(!d.collection.includes(name)){d.collection.push(name);s.inv[key]=(Number(s.inv[key])||0)+1;awarded.push(name)}s.magic22.lanternDecor=true;return awarded}
 function openMenu(){
  if(!state)return;
  if(availableDay()<22||cfg().enabled===false){let w=box();w.append(el('p','La fête des lumières ouvre le 22 décembre à minuit, heure de Paris.','prose'),button('Retour au calendrier',calendar));show('Jour 22 · À venir',w);return}
  data();let w=box(),art=el('canvas');festivalArt(art);w.append(art,el('p','Les habitants ont installé des stands, des lumières et de petits jeux. Réussis les attractions du parcours et rapporte des tickets lumineux. Aucun pari, aucune mise.','prose'));
  let d=data(),run=d.run;
  if(run&&!run.finished){let free=!!run.free;w.append(el('p',`${free?'Attraction libre':LEVELS[run.difficulty].name} · ${run.won.length}/${run.ids.length} attractions · ${run.tickets} tickets`,'gold'),button(free?'Recommencer l’attraction libre':'Reprendre le parcours',()=>free?freeRound(run.ids[0]):start(run.difficulty,true),'primary'),button('Abandonner ce parcours',()=>{d.run=d.suspendedRun||null;delete d.suspendedRun;persist();openMenu()}))}
  let list=el('div',undefined,'fair22-levels');for(let i=1;i<=3;i++){let l=LEVELS[i],c=difficultyConfig(i),disabled=cfg().enabled===false||!!(run&&!run.finished);list.append(button(`${l.name} · ${c.attractions} attractions · ${c.tickets} tickets · ${c.reward} Cœurs`,()=>start(i),disabled?'':'primary'))}w.append(list);
  w.append(el('p',`Tickets : ${d.tickets} · Souvenirs : ${d.collection.length}/10 · ${state.day22Stars===1?'étoile obtenue':'étoile à illuminer'}`,'muted'),button('Fête foraine et souvenirs',fairground));if(d.unlocked)w.append(button('Exploration libre · dix attractions',()=>freePlay()));if(hint)w.append(el('p','Astuce : les jeux gardent leur progression entre les stands. Chaque stand se joue avec des pressions séparées.','hint'));
  w.append(button(hint?'Masquer l’aide':'Afficher l’aide',()=>{hint=!hint;openMenu()}),button('Retour au calendrier',calendar));show('Jour 22 · La fête des lumières',w);
 }
 function start(difficulty,resume=false){
  let d=data(),c=difficultyConfig(difficulty);
  if(cfg().enabled===false){toast('La fête est désactivée dans les réglages.');return}
  let allowed=LEVELS[difficulty].ids.filter(attractionEnabled).slice(0,c.attractions);
  if(allowed.length<c.attractions){toast('Il manque des attractions actives pour ce parcours.');return}
  if(!resume||!validRun(d.run)||d.run.difficulty!==difficulty)d.run={difficulty,ids:allowed,index:0,won:[],tickets:0,score:0,finished:false,seed:(Date.now()>>>0)};
  persist();playNext();
 }
 function playNext(){let d=data(),r=d.run;if(!r){openMenu();return}if(r.index>=r.ids.length){finishRun();return}let id=r.ids[r.index],a=ATTRACTIONS.find(x=>x.id===id);session=newSession(id,r);round(a)}
 function finishAttraction(points=100){
  if(session?.done)return;session.done=true;let d=data(),r=d.run;if(!r)return;let id=r.ids[r.index];if(!r.won.includes(id)){r.won.push(id);r.score+=Math.max(1,Math.floor(points));r.tickets++;d.tickets=Math.min(9999,d.tickets+1);d.played=[...new Set([...d.played,id])];r.index++;persist()}
  d.records[id]=Math.max(Number(d.records[id])||0,points);chime();
  let a=ATTRACTIONS.find(v=>v.id===id),w=box();w.append(el('p',`${a.icon} Bravo ! Le stand est réussi. +1 ticket lumineux.`, 'prose'),el('p',`${r.won.length}/${r.ids.length} attractions · ${r.tickets} tickets · ${r.score} points`,'gold'),button(r.index>=r.ids.length?'Voir les récompenses':'Attraction suivante',()=>r.index>=r.ids.length?finishRun():playNext(),'primary'));show('Ticket lumineux obtenu',w)
 }
 function finishRun(){
  let d=data(),r=d.run;if(!r||r.finished)return;
  if(r.free){r.finished=true;d.records[r.ids[0]]=Math.max(Number(d.records[r.ids[0]])||0,r.score);d.history.push({difficulty:1,score:r.score,at:Date.now(),tickets:r.tickets,freeAttraction:r.ids[0]});d.history=d.history.slice(-30);d.run=d.suspendedRun||null;delete d.suspendedRun;persist();let w=box();w.append(el('p','Attraction terminée ! Le record est conservé. Cette visite libre ne donne ni Cœurs ni étoile du calendrier.','prose'),el('p',`+${r.tickets} ticket lumineux · ${r.score} points`,'gold'),button('Retour à la fête',fairground,'primary'));show('Fête foraine · attraction terminée',w);return}
  let c=difficultyConfig(r.difficulty),rewardKey='day22Awarded',step=rewardStep(r.difficulty,state[rewardKey]),delta=step.delta,first=state.day22Stars!==1;
  state[rewardKey]=step.total;state.day22Stars=1;state.day22Best=Math.max(Number(state.day22Best)||0,r.difficulty);state.day22Record=Math.max(Number(state.day22Record)||0,r.score);
  if(first){state.stars=Number(state.stars||0)+1;if(typeof countStars==='function')countStars(state)}
  state.coins=Math.max(0,Number(state.coins)||0)+delta;state.xp=Math.min(999999,(Number(state.xp)||0)+8);if(typeof skillGain==='function')skillGain(state,'exploration',1);
  d.records[r.difficulty]=Math.max(Number(d.records[r.difficulty])||0,r.score);d.history.push({difficulty:r.difficulty,score:r.score,at:Date.now(),tickets:r.tickets});d.history=d.history.slice(-30);d.unlocked=true;
  grantSouvenirs(d);
  r.finished=true;persist();let w=box();w.append(el('p','Les lanternes s’allument au-dessus de Valloi. Les habitants applaudissent et la fête entière se reflète dans la neige.','prose'),el('p',`+${delta} Cœurs · ${first?'étoile unique obtenue':'étoile déjà obtenue'} · peluche exclusive · décoration lumineuse · ${r.tickets} tickets · ${r.score} points`,'gold'),button('Explorer la fête foraine',fairground,'primary'),button('Retour au calendrier',calendar));show('Victoire · La fête des lumières',w)
 }
 function retry(){if(!session)return;session=newSession(session.id,data().run);playCurrent()}
 function playCurrent(){let r=data().run,a=ATTRACTIONS.find(x=>x.id===session?.id);if(!a)return;round(a)}
 function gameHint(a){let h={claw:'Le repère doré indique la bonne case.',ducks:'Cherche le canard marqué d’une petite étoile.',rings:'Le piquet au ruban rouge est le bon.',knockdown:'Vise la pile avec le flocon.',pony:'Le fanion vert marque le bon moment.',memory:'Lis la suite de gauche à droite, puis répète-la.',balloons:'La couleur à chercher est indiquée juste au-dessus.',maze:'L’itinéraire lumineux mène à la sortie.',bumper:'Suis le chemin en étoiles avec une direction par pression.',lanterns:'Observe le motif affiché et allume les mêmes lanternes.'}[a.id];let w=box();w.append(el('p',h,'hint'),button('Retour au stand',playCurrent,'primary'));show('Indice · '+a.name,w)}
 function round(a){
  if(!session)return;
  let body=el('div',undefined,'fair22-play'),controls=[];
  if(a.kind==='timing'){
   let target=session.target%3,marker=session.tick%3,places=el('div',undefined,'fair22-choices');places.append(el('p',`${a.id==='claw'?'Pince':'Fanion'} : ${[0,1,2].map(x=>x===marker?'◆':'◇').join('  ')} · repère doré ${target+1}`,'fair22-sequence'));
   controls.push(button(a.id==='claw'?'Déplacer la pince':'Faire courir le cheval',()=>{session.tick=(session.tick+1)%3;round(a)}));
   controls.push(button(a.id==='claw'?'Saisir la peluche':'Déclencher le fanion',()=>timingHit(session.tick,target)?finishAttraction(a.id==='claw'?110:120):toast('Le bon moment n’est pas encore là. Réessaie !'),'primary'));
   body.append(places);
  }else if(a.kind==='target'){
   let target=session.target%4;body.append(el('p',a.id==='ducks'?'Canard à l’étoile : doré':a.id==='rings'?'Piquet au ruban : rouge':a.id==='balloons'?'Ballon à chercher : jaune':'Pile à renverser : flocon','gold'));
   let row=el('div',undefined,'fair22-choices');let labels=a.id==='ducks'?['Bleu','Vert','Doré','Rose']:a.id==='rings'?['Bleu','Rouge','Vert','Or']:a.id==='balloons'?['Bleu','Vert','Jaune','Rose']:['Lune','Flocon','Étoile','Sapin'];
   for(let i=0;i<4;i++)row.append(button(labels[i]+(i===target?' ✨':''),()=>targetHit(a.id,i)?finishAttraction(100):toast('Pas tout à fait, le stand reste prêt.')));body.append(row);
  }else if(a.kind==='memory'){
   let icons=['🔴','🟢','🔵','🟡'],seq=session.sequence;
   body.append(el('p','Suite à retenir : '+seq.map(i=>icons[i]).join(' '),'fair22-sequence'));
   let row=el('div',undefined,'fair22-choices');for(let i=0;i<4;i++)row.append(button(icons[i],()=>{if(!sequenceHit(seq,session.step,i)){session.step=0;toast('Suite à reprendre depuis le début.');round(a);return}if(++session.step>=seq.length)finishAttraction(120);else round(a)}));body.append(row,el('p','Choix '+session.step+'/'+seq.length,'muted'));
  }else if(a.kind==='maze'){
   let names={up:'Haut',down:'Bas',left:'Gauche',right:'Droite'};
   body.append(el('p',`Reflet à l’intersection ${session.maze+1}/4 · la lanterne est au bout du passage.`,'fair22-sequence'));
   let row=el('div',undefined,'fair22-controls');for(let dir of ['up','left','down','right'])row.append(button(names[dir],()=>{if(!routeHit(MAZE_ROUTE,session.maze,dir)){session.maze=0;toast('Miroir sans issue · retour à l’entrée.');round(a);return}session.maze++;if(session.maze===MAZE_ROUTE.length)finishAttraction(130);else round(a)}));body.append(row);
  }else if(a.kind==='drive'){
   let symbols={up:'↑',down:'↓',left:'←',right:'→'};
   body.append(el('p',`Voiture sur ${session.drive+1}/6 · étoiles à ramasser ✨✨✨`,'fair22-sequence'),el('p','Suis les bornes lumineuses du circuit.','muted'));
   let row=el('div',undefined,'fair22-controls');for(let dir of ['up','left','down','right'])row.append(button(symbols[dir],()=>{if(!routeHit(DRIVE_ROUTE,session.drive,dir)){session.drive=0;toast('Tu es revenue au départ. Suis les bornes lumineuses.');round(a);return}session.drive++;if(session.drive>=DRIVE_ROUTE.length)finishAttraction(150);else round(a)}));body.append(row);
  }else if(a.kind==='lights'){
   let target=[true,true,false],current=session.lights;body.append(el('p','Motif à reproduire : ✨ ✨ ○','fair22-sequence'));
   let row=el('div',undefined,'fair22-choices');for(let i=0;i<3;i++)row.append(button(`Lanterne ${i+1} · ${current[i]?'allumée':'éteinte'} ${current[i]?'✨':'○'}`,()=>{current[i]=!current[i];if(lanternsSolved(current,target))finishAttraction(120);else round(a)}));body.append(row);
  }
  roundShell(a,body,controls);
 }
 function roundShell(a,body,controls){
  let w=box(),art=el('canvas');festivalArt(art,a,session.step*.35);let r=data().run;
  w.append(art,el('p',`${r.won.length}/${r.ids.length} stands · ${r.tickets} tickets · ${r.score} points`,'gold'),el('h3',`${a.icon} ${a.name}`),el('p',a.text,'prose'),body);
  if(controls.length){let row=el('div',undefined,'fair22-controls');controls.forEach(b=>row.append(b));w.append(row)}
  w.append(button('Aide',()=>gameHint(a)),button('Recommencer ce stand',retry),button('Quitter en gardant les tickets',leaveAttraction));show('Fête foraine · '+a.name,w)
 }
 function freePlay(){let d=data(),w=box();w.append(el('p','Les stands restent accessibles après la fête. Les nouvelles parties donnent des records, mais aucune étoile ni récompense du calendrier.','prose'));
  for(let a of ATTRACTIONS.filter(x=>attractionEnabled(x.id)))w.append(button(`${a.icon} ${a.name} · jouer`,()=>freeRound(a.id)));
  w.append(button('Grande roue · panorama',wheel),button('Carrousel',carousel),button('Souvenirs',fairground),button('Retour',openMenu));show('Exploration libre · dix attractions',w)
 }
 function freeRound(id){let a=ATTRACTIONS.find(x=>x.id===id);let d=data();if(d.run&&!d.run.finished&&!d.run.free)d.suspendedRun=d.run;d.run={difficulty:1,ids:[id],index:0,won:[],tickets:0,score:0,finished:false,seed:Date.now()>>>0,free:true};session=newSession(id,d.run);round(a)}
 function leaveAttraction(){let d=data();if(d.run?.free){d.run=d.suspendedRun||null;delete d.suspendedRun}persist();openMenu()}
 function fairground(){let d=data(),w=box(),art=el('canvas');festivalArt(art);w.append(art,el('p','La grande place reste ouverte après le calendrier : stands, carrousel, grande roue, chalet de restauration et jardin des lanternes. Les visiteurs peuvent revenir aux attractions et conserver leurs tickets.', 'prose'),el('p',`Portefeuille : ${d.tickets} ticket(s) lumineux.`,'gold'));
  w.append(button('Grande roue · tour panoramique',wheel,'primary'),button('Carrousel · choisir une monture',carousel),button('Jardin des lanternes · photo',()=>photo('Jardin des lanternes')),button('Chalet · chocolat chaud',snack),button('Boutique de souvenirs',shop));
  let visits=el('div',undefined,'fair22-collection');for(let a of ATTRACTIONS){let b=button(`${a.icon} ${a.name} · ${d.records[a.id]||0} pts`,()=>freeRound(a.id));b.disabled=!d.unlocked||!attractionEnabled(a.id);visits.append(b)}w.append(el('h3','Attractions permanentes'),visits,button('Retour',openMenu));show('Fête foraine de Valloi',w)
 }
 function photo(place){let d=data();d.photos.push({place,at:Date.now()});d.photos=d.photos.slice(-20);persist();toast('Photo de la fête ajoutée aux souvenirs.');fairground()}
 function wheel(){if(animation)cancelAnimationFrame(animation);let w=box(),canvas=el('canvas');canvas.width=320;canvas.height=190;let g=canvas.getContext('2d');g.imageSmoothingEnabled=false;let phase=0;function draw(){if(!canvas.isConnected){animation=0;return}g.clearRect(0,0,320,190);g.fillStyle='#1c3854';g.fillRect(0,0,320,190);g.fillStyle='#f4ecda';g.fillRect(0,160,320,30);for(let i=0;i<20;i++){let x=(i*47)%320,y=(i*29+6)%150;g.fillStyle='#fff';g.fillRect(x,y,2,2)}let cx=160,cy=82,r=58;g.strokeStyle='#e7c77c';g.lineWidth=3;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();for(let i=0;i<8;i++){let a=phase+i*Math.PI/4,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;g.strokeStyle='#d5ad75';g.beginPath();g.moveTo(cx,cy);g.lineTo(x,y);g.stroke();g.fillStyle=COLORS[i%4];g.fillRect(x-5,y-3,10,9)}g.fillStyle='#ffdd8e';g.fillRect(cx-5,cy-5,10,10);phase+=.018;animation=requestAnimationFrame(draw)}draw();w.append(el('p','La cabine s’élève doucement au-dessus des maisons éclairées.','prose'),canvas,button('Prendre une photo',()=>photo('Grande roue · panorama')),button('Descendre',fairground));show('Grande roue',w);chime()}
 function carousel(){let w=box(),mount=el('select');for(let x of ['Cheval blanc','Renard doré','Dragon de bois','Licorne de neige']){let o=el('option',x);o.value=x;mount.append(o)}let display=el('div','🎠','fair22-carousel');mount.onchange=()=>{display.textContent=mount.value.includes('Cheval')?'🐴':mount.value.includes('Renard')?'🦊':mount.value.includes('Dragon')?'🐉':'🦄'};w.append(el('p','Choisis une monture et regarde le carrousel tourner.','prose'),mount,display,button('Faire un tour',()=>{display.classList.toggle('fair22-spin');chime();toast('Le carrousel tourne sous les guirlandes.')}),button('Prendre une photo',()=>photo('Carrousel · '+mount.value)),button('Retour à la fête',fairground));show('Carrousel de Valloi',w)}
 function snack(){let w=box();w.append(el('p','Au chalet, on offre une boisson chaude aux visiteurs. Elle ne coûte ni Cœurs ni tickets.','prose'),button('Préparer un chocolat chaud',()=>{state.inv=state.inv&&typeof state.inv==='object'?state.inv:{};state.inv.chocolatChaud=(Number(state.inv.chocolatChaud)||0)+1;persist();toast('Chocolat chaud ajouté à l’inventaire.');fairground()}),button('Retour à la fête',fairground));show('Chalet gourmand',w)}
 const SOUVENIRS=[['Peluche ours',3],['Peluche lapin',3],['Peluche renard',4],['Peluche dragon',5],['Peluche licorne',5],['Boule à neige',4],['Miniature de grande roue',6],['Miniature de carrousel',6],['Lanternes',2],['Ballons décoratifs',2]];
 function shop(){let d=data(),w=box();w.append(el('p',`Souvenirs déterministes, sans hasard ni achat réel. Tickets disponibles : ${d.tickets}.`,'prose'));for(let [name,cost] of SOUVENIRS){let b=button(`${name} · ${cost} tickets`,()=>{if(d.collection.includes(name)){toast('Cet objet est déjà dans ta collection.');return}if(d.tickets<cost){toast('Il te manque des tickets lumineux.');return}d.tickets-=cost;d.collection.push(name);persist();shop()});b.disabled=d.collection.includes(name);w.append(b)}w.append(el('h3','Collection'),el('p',d.collection.length?d.collection.join(' · '):'Aucun souvenir pour le moment.','fair22-copy'),button('Retour à la fête',fairground));show('Boutique de souvenirs',w)}
 function phoneApp(){let d=data(),w=box();let art=el('canvas');festivalArt(art);w.append(el('p',`Fête foraine · ${d.tickets} tickets · ${d.collection.length} souvenirs · ${d.photos.length} photos`,'prose'),button('Ouvrir la carte de la fête',fairground),button('Voir les records',records),button('Voir les photos',()=>photoList()));show('Fête foraine',w)}
 function records(){let d=data(),w=box();for(let i=1;i<=3;i++)w.append(el('p',`${LEVELS[i].name} · ${Number(d.records[i])||0} points`));for(let a of ATTRACTIONS)w.append(el('p',`${a.name} · ${Number(d.records[a.id])||0} points`,'muted'));w.append(button('Retour à la fête',fairground));show('Records de la fête',w)}
 function photoList(){let w=box(),d=data();for(let p of d.photos.slice().reverse())w.append(el('p',p.place+' · souvenir enregistré'));w.append(button('Retour',fairground));show('Photos de la fête',w)}
 function lab(){if(!(typeof LAB_MODE!=='undefined'&&LAB_MODE&&typeof testAuthorized!=='undefined'&&testAuthorized))return false;let w=box();w.append(el('p','Laboratoire isolé : ce mode utilise la sauvegarde de test du jeu. Les essais ne touchent pas aux sauvegardes principales.','prose'));for(let id of ATTRACTIONS){let a=button(`Tester ${aName(id)} en test isolé`,()=>freeRound(id));a.disabled=!attractionEnabled(id);w.append(a)}for(let i=1;i<=3;i++){let b=button('Simuler le parcours '+LEVELS[i].name,()=>{let result=simulate(i);toast(`${LEVELS[i].name} · ${result.attractions} attractions · ${result.tickets} tickets · parcours terminé`)});w.append(b)}w.append(button('Retour au laboratoire',()=>testPanel('jeux')));show('Jour 22 · Laboratoire',w);return true}
 function aName(id){return ATTRACTIONS.find(x=>x.id===id)?.name||id}
 function simulate(level){let l=LEVELS[level],c=difficultyConfig(level),ids=l.ids.filter(attractionEnabled).slice(0,c.attractions);if(ids.length<c.attractions)throw Error('Attractions requises désactivées');let tickets=0,score=0,won=0;for(let id of ids){let result=simulateAttraction(id,23);if(!result.complete)throw Error('Attraction en échec dans simulation : '+id);won++;tickets+=result.ticket;score+=result.score}return {attractions:won,tickets,score,complete:won===c.attractions&&tickets>=c.tickets}}
 const style=document.createElement('style');style.textContent='.fair22{display:grid;gap:10px;color:#f2e5d0}.fair22 canvas{width:100%;max-height:190px;object-fit:cover;image-rendering:pixelated;border:1px solid #c8a576;border-radius:4px}.fair22 h3{margin:2px 0;color:#f3d9ae;font-weight:normal}.fair22-levels,.fair22-choices,.fair22-controls,.fair22-collection{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px}.fair22 button{min-height:44px}.fair22-sequence{text-align:center;padding:12px;background:#15273b;border:1px solid #c8a576;letter-spacing:.13em}.fair22-carousel{font-size:62px;text-align:center;padding:18px;background:radial-gradient(#ffe49e77,#243b50);transform-origin:center}@keyframes fair22spin{to{transform:rotate(360deg)}}.fair22-spin{animation:fair22spin 2.2s linear infinite}@media(prefers-reduced-motion:reduce){.fair22-spin{animation:none}}';document.head.append(style);
 window.fair22Menu=openMenu;window.fair22Lab=lab;window.fair22Phone=phoneApp;window.fair22Stop=stop;
 window.fair22Core={ATTRACTIONS,LEVELS,difficultyConfig,simulate,simulateAttraction,validRun,targetHit,timingHit,sequenceHit,routeHit,lanternsSolved,rewardStep,grantSouvenirs,colors:COLORS};
 const priorClose=window.closePanel;if(typeof priorClose==='function')window.closePanel=function(...a){stop();return priorClose.apply(this,a)};
 if(typeof window.testPanel==='function'){let prior=window.testPanel;window.testPanel=function(tab,...args){prior(tab,...args);if(tab==='jeux'){let root=document.getElementById('panel-content');if(root&&!root.querySelector('[data-fair22-lab]')){let b=button('Tester les dix attractions du Jour 22',()=>lab());b.dataset.fair22Lab='true';root.append(b)}}}}
})();
