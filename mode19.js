/* Valloi 0.19.0 — Atelier de mode. Pure client-side, stored in the active save. */
(() => {
 'use strict';
 const THEMES=[
  {id:'winter',name:'Hiver',colors:['bleu','ivoire'],swatches:['#426c91','#e6e5d8'],patterns:['flocons','rayures'],fabrics:['laine','velours']},
  {id:'elegance',name:'Élégance',colors:['noir','or'],swatches:['#34343d','#d5b568'],patterns:['lignes','broderie'],fabrics:['soie','velours']},
  {id:'romance',name:'Romance',colors:['bordeaux','ivoire'],swatches:['#8e4053','#e6dfce'],patterns:['cœurs','fleurs'],fabrics:['soie','coton']},
  {id:'sport',name:'Sport',colors:['bleu','vert'],swatches:['#447ea0','#5b976b'],patterns:['rayures','carreaux'],fabrics:['coton','lin']},
  {id:'fantasy',name:'Fantastique',colors:['violet','argent'],swatches:['#8e74bb','#becbd2'],patterns:['étoiles','broderie'],fabrics:['soie','laine']},
  {id:'evening',name:'Soirée',colors:['noir','bordeaux'],swatches:['#34343d','#8e4053'],patterns:['étoiles','lignes'],fabrics:['soie','velours']},
  {id:'nature',name:'Nature',colors:['vert','terre'],swatches:['#5b976b','#9c7956'],patterns:['feuilles','fleurs'],fabrics:['lin','coton']},
  {id:'royal',name:'Royauté',colors:['bordeaux','or'],swatches:['#8e4053','#d5b568'],patterns:['carreaux','broderie'],fabrics:['velours','soie']}
 ];
 const CATS=[['tops','Hauts'],['bottoms','Bas'],['dresses','Robes'],['suits','Costumes'],['coats','Manteaux'],['sleep','Pyjamas'],['sport','Tenues sportives'],['shoes','Chaussures'],['bags','Sacs'],['jewelry','Bijoux et accessoires']];
 const COLORS=[['bleu','#426c91'],['ivoire','#e6e5d8'],['bordeaux','#8e4053'],['vert','#5b976b'],['or','#d5b568'],['violet','#8e74bb'],['argent','#becbd2'],['terre','#9c7956'],['noir','#34343d'],['cuivre','#bd805e']];
 const PATTERNS=['uni','flocons','rayures','carreaux','fleurs','étoiles','broderie','feuilles','lignes','géométrique'];
 const FABRICS=['coton','laine','lin','soie','velours','tissu recyclé'];
 const ICONS=['✦','❄','❧','♧','◇','☾','✿','⌁','♢','✧'];
 const FURNITURE=['Machine à coudre','Table de couture','Mannequin','Portant à vêtements','Miroir sur pied','Coiffeuse','Dressing','Armoire à chaussures','Présentoir à bijoux','Étagère à tissus'];
 const HAIR=['brun','blond','noir','cuivré','argent','violet'],HAIRSTYLES=['court','long','bouclé','tressé'],FACES=['rond','ovale','carré'],EXPRESSIONS=['sourire','calme','concentré'];
 const SKINS=['#f0c7a6','#d9ad85','#b98467','#875a46','#613f37'];
 const CATALOG=CATS.flatMap(([cat,label],ci)=>Array.from({length:10},(_,i)=>({id:`${cat}_${String(i+1).padStart(2,'0')}`,cat,label,name:`${['Aube','Givre','Promenade','Étoile','Nuit','Balade','Horizon','Jardin','Velours','Lumière'][i]} · ${label.toLowerCase()}`,color:COLORS[(i+ci*3)%COLORS.length][0],shape:(i+ci)%5,pattern:PATTERNS[(i*3+ci)%PATTERNS.length]})));
 const makeData=()=>({version:1,day18Best:0,day18Stars:0,day18Awarded:0,run:null,wardrobe:[],favorites:[],equipped:{top:CATALOG[0].id,bottom:CATALOG[10].id,shoes:CATALOG[70].id,accessory:CATALOG[90].id},appearance:{hair:'brun',hairstyle:'court',face:'ovale',expression:'sourire',build:'standard',skin:'#d9ad85'},creations:[],placedFurniture:[],materials:{coton:3,laine:2,lin:2,soie:1,velours:1,tissu:3,fil:5,boutons:4,rubans:2,teinture:2,fleurs:2},brand:{name:'Maison Valloi',logo:'✦',collection:'Collection des neiges',price:35,stock:0,auto:false,sales:0},atelier:{orders:0,earnings:0},shown:0});
 const ensure=()=>{if(!state)throw Error('Charge une partie avant d’ouvrir l’atelier.');if(!state.mode19||typeof state.mode19!=='object')state.mode19=makeData();let d=state.mode19,def=makeData();for(const [k,v] of Object.entries(def))if(d[k]===undefined)d[k]=structuredClone(v);for(const k of Object.keys(def.materials))d.materials[k]=Math.max(0,Math.min(999,Number(d.materials[k])||0));state.day18Best=Math.max(Number(state.day18Best)||0,Number(d.day18Best)||0);if(d.unlockedExclusive&&!CATALOG.some(x=>x.id==='m19_coatexclusive'))CATALOG.push({id:'m19_coatexclusive',cat:'coats',label:'Exclusif',name:'Manteau des lumières',color:'or',shape:4,pattern:'broderie'});return d};
 const safeText=(v,fallback,max=48)=>typeof v==='string'&&v.trim()?v.trim().slice(0,max):fallback;
 const c=txt=>el('div',undefined,'m19-card');
 const heading=(s)=>el('h3',s,'m19-title');
 const row=(...nodes)=>{let x=el('div',undefined,'m19-row');x.append(...nodes);return x};
 const chip=(label,active,fn)=>{let b=button(label,fn,active?'primary':'');b.classList.add('m19-chip');return b};
 const commit=()=>{commitLife();};
 const style=()=>{if(document.getElementById('mode19-style'))return;let s=document.createElement('style');s.id='mode19-style';s.textContent=`.m19-wrap{max-height:min(67vh,680px);overflow:auto;padding:2px}.m19-card{background:#1b2b40;border:1px solid #9c805944;border-radius:10px;padding:14px;margin:10px 0}.m19-title{margin:.2rem 0 .65rem;color:#ead3a6}.m19-row{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}.m19-chip{min-height:42px;padding:8px 11px}.m19-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}.m19-choice{min-height:54px;text-align:left;white-space:normal}.m19-swatch{width:42px;height:42px;padding:0;border:2px solid #e8ddc8}.m19-canvas{display:block;width:min(100%,360px);height:auto;image-rendering:pixelated;background:#d6e4eb;border:2px solid #d5bd8a;border-radius:8px;margin:8px auto}.m19-field{display:grid;gap:5px;margin:9px 0}.m19-field input,.m19-field select{min-height:42px;width:100%;padding:8px;border-radius:5px}.m19-muted{color:#c3cbd3}.m19-score{font-size:1.15rem;color:#f0d398}.m19-pixel-grid{display:grid;grid-template-columns:repeat(8,24px);gap:2px;justify-content:center;margin:10px}.m19-pixel{width:24px;height:24px;padding:0;border-radius:1px}.m19-runway{position:relative;overflow:hidden;border-radius:8px;background:linear-gradient(#15243a 60%,#bb9d72 60%);min-height:220px}.m19-lights{position:absolute;inset:0;background:radial-gradient(ellipse at 18% 0,#e6d6a433,transparent 28%),radial-gradient(ellipse at 80% 0,#e6d6a433,transparent 30%);pointer-events:none}.m19-small{font-size:.92rem;color:#c3cbd3}@media(max-width:520px){.m19-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.m19-pixel-grid{grid-template-columns:repeat(8,22px)}.m19-pixel{width:22px;height:22px}}`;
  document.head.append(s)};
 const wrap=()=>{style();let w=el('div',undefined,'m19-wrap');return w};
 const section=(b,title,desc)=>{let box=el('section',undefined,'m19-card');box.append(heading(title));if(desc)box.append(el('p',desc,'m19-muted'));box.append(b);return box};
 const field=(title,value,onchange,type='text')=>{let l=el('label',title,'m19-field'),i=el('input');i.type=type;i.value=value;i.onchange=()=>onchange(i.value);l.append(i);return l};
 const garment=(id)=>CATALOG.find(x=>x.id===id)||(()=>{let item=state?.mode19?.creations?.find(x=>x.id===id);return item?{...item,cat:item.type||'tops',label:'Création'}:CATALOG[0]})();
 function draw(canvas, outfit={}, view=0,