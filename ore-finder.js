/* View 5: private, read-only mineral search. Everything stays in this tab. */
'use strict';
(()=>{
 const TYPES=[
  {id:'diamond',name:'Diamant',item:'diamond_ore',color:'#53e4e6'},
  {id:'iron',name:'Fer',item:'iron_ore',color:'#e4b79c'},
  {id:'gold',name:'Or',item:'gold_ore',color:'#f9cd58'},
  {id:'redstone',name:'Redstone',item:'redstone_ore',color:'#ff6a74'},
  {id:'lapis',name:'Lapis-lazuli',item:'lapis_ore',color:'#729dff'},
  {id:'copper',name:'Cuivre',item:'copper_ore',color:'#ef995f'},
  {id:'emerald',name:'Émeraude',item:'emerald_ore',color:'#5be89e'},
  {id:'coal',name:'Charbon',item:'coal_ore',color:'#a9b5b4'},
  {id:'ancient',name:'Débris antiques',item:'ancient_debris',color:'#bb8b79'},
  {id:'quartz',name:'Quartz du Nether',item:'nether_quartz_ore',color:'#f0e2d3'},
  {id:'nether_gold',name:'Or du Nether',item:'nether_gold_ore',color:'#d8a43c'},
  {id:'raw_iron',name:'Bloc de fer brut',item:'raw_iron_block',color:'#d2ad86'},
  {id:'raw_copper',name:'Bloc de cuivre brut',item:'raw_copper_block',color:'#c67c45'},
  {id:'raw_gold',name:'Bloc d’or brut',item:'raw_gold_block',color:'#f1e68d'}
 ];
 const S={files:[],chosen:new Set([0]),x:0,y:-59,z:0,radius:256,minY:-64,maxY:319,filter:'all',page:1,worker:null,working:false,progress:null,result:null,sorted:[],distances:null,selected:null,map:null,warning:'',drag:null};
 const $=id=>document.getElementById(id);
 const H=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=x=>new Intl.NumberFormat('fr-FR').format(x);
 const nInput=(value,min,max,fallback=0)=>{let n=Number(value);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.floor(n))):fallback};
 const button=(label,action,attrs='',cls='')=>'<button type="button" class="btn '+cls+'" data-ore-action="'+action+'" '+attrs+'>'+label+'</button>';
 const labelPoint=(x,y,z)=>'X '+x+' · Y '+y+' · Z '+z;
 const point=i=>{const a=S.result.rows,k=i*4;return{x:a[k],y:a[k+1],z:a[k+2],type:a[k+3],i}}
 const isOrePage=()=>$('ore-root')!==null;
 const fileName=f=>f.name;
 const prettySize=n=>n<1024*1024?Math.round(n/1024)+' Ko':(n/(1024*1024)).toFixed(1)+' Mo';
 const fmtDist=n=>Number.isFinite(n)?new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(n)+(n===1?' bloc':' blocs'):'—';
 function nearestRegion(){return 'r.'+Math.floor(S.x/512)+'.'+Math.floor(S.z/512)+'.mca'}
 function searchStatus(){const r=S.result;if(!r)return '';const o=r.options,changed=o.x!==S.x||o.z!==S.z||o.radius!==S.radius||o.minY!==S.minY||o.maxY!==S.maxY||S.chosen.size!==o.selected.length||o.selected.some(i=>!S.chosen.has(i));return changed?'<div class="ore-note warn">Les paramètres de recherche ont changé. Les résultats restent ceux de la dernière analyse ; relance-la pour couvrir la nouvelle zone.</div>':''}
 function filesMarkup(){
  if(!S.files.length)return '<p class="ore-file-empty">Aucune région sélectionnée</p>';
  const regions=S.files.filter(f=>/\.mca$/i.test(f.name)),ext=S.files.length-regions.length;
  return '<div class="ore-file-summary"><strong>'+regions.length+' région'+(regions.length!==1?'s':'')+'</strong><span> · '+prettySize(S.files.reduce((a,f)=>a+f.size,0))+(ext?' · '+ext+' fichier(s) externe(s)':'')+'</span></div><div class="ore-file-list">'+S.files.slice(0,7).map(f=>'<span title="'+H(fileName(f))+'">'+H(fileName(f))+'</span>').join('')+(S.files.length>7?'<span>+'+(S.files.length-7)+'</span>':'')+'</div>';
 }
 function picks(){return TYPES.map((t,i)=>'<button type="button" class="ore-pick '+(S.chosen.has(i)?'picked':'')+'" data-ore-action="pick" data-kind="'+i+'" aria-pressed="'+S.chosen.has(i)+'" '+(S.working?'disabled':'')+'><span class="ore-pick-icon" style="--ore-color:'+t.color+'">'+(typeof icon==='function'?icon(t.item):'<span class="ore-dot"></span>')+'</span><span>'+H(t.name)+'</span><span class="ore-tick" aria-hidden="true">'+(S.chosen.has(i)?'✓':'＋')+'</span></button>').join('')}
 function progressMarkup(){
  if(S.working){const p=S.progress||{file:'Préparation…',fileIndex:0,totalFiles:1,chunk:0,scanned:0,sectionsRead:0,found:0,errors:0};let percent=Math.max(0,Math.min(100,Math.round((p.fileIndex+p.chunk/1024)/Math.max(1,p.totalFiles)*100)));return '<div class="ore-progress"><div class="section-title"><strong>Analyse en cours… '+percent+' %</strong><span>'+H(p.file)+'</span></div><div class="meter"><div style="width:'+percent+'%"></div></div><p class="sub">'+number(p.scanned)+' chunks lus · '+number(p.sectionsRead)+' sections lues · '+number(p.found)+' blocs trouvés'+(p.errors?' · '+p.errors+' erreurs':'')+'</p></div>'}
  if(S.warning)return '<div class="ore-note warn" role="alert">'+H(S.warning)+'</div>';
  if(S.result){let r=S.result,partial=r.errors||r.noterrain||!r.sectionsRead||r.limit;return '<div class="ore-note '+(partial?'warn':'ok')+'" role="status">'+(partial?'Analyse à vérifier : ':'✓ Analyse terminée : ')+number(r.scanned)+' chunks lus · '+number(r.sectionsRead)+' sections de blocs lues'+(r.errors?' · '+number(r.errors)+' erreur(s)':'')+(r.noterrain?' · '+number(r.noterrain)+' chunks sans terrain':'')+'.</div>'}
  return '';
 }
 function page(){return '<div id="ore-root">'+
  '<div class="page-heading"><div><h1>Ore Finder</h1><p class="sub">Trouve les minerais déjà présents dans ton monde Java.</p></div><div class="ore-heading-buttons"><span class="ore-private"><span class="world-dot"></span> Analyse locale · lecture seule</span><button class="btn small" data-view="guide">? Tutoriel</button></div></div>'+
  '<div class="ore-setup"><section class="panel ore-upload"><div class="section-title"><h2>Fichiers du monde</h2><span>.mca / .mcc</span></div><div id="ore-drop" class="ore-drop"><span class="ore-upload-icon">⇧</span><strong>Dépose tes fichiers de région ici</strong><p>ou choisis les fichiers de ton dossier <code>region</code>.</p><div class="ore-upload-buttons">'+button('Choisir les fichiers','files','','primary')+button('Choisir le dossier','folder','','ghost')+'</div><input id="ore-file-input" type="file" accept=".mca,.mcc" multiple hidden><input id="ore-folder-input" type="file" webkitdirectory multiple hidden></div><div id="ore-files">'+filesMarkup()+'</div><p class="source-note">Ferme ton monde avant de sélectionner les fichiers pour lire la dernière sauvegarde. Sélectionne une seule dimension à la fois.</p><details class="ore-help"><summary>Où trouver mes fichiers ?</summary><p>Windows : <code>%appdata%\\.minecraft\\saves</code><br>En Java 26.1+ : ouvre ton monde, puis <code>dimensions/minecraft/overworld/region</code>. Pour le Nether : <code>dimensions/minecraft/the_nether/region</code>. Dans un ancien monde, le dossier <code>region</code> peut encore se trouver directement à la racine. Ne sélectionne pas <code>entities</code> ou <code>poi</code>. <button class="btn small ghost" data-view="guide">Voir le tutoriel étape par étape</button></p></details></section>'+
  '<section class="panel"><div class="section-title"><h2>Ta position</h2><span>F3 dans le jeu</span></div><p class="sub">Les distances sont calculées depuis ces coordonnées.</p><div class="ore-coords">'+['x','y','z'].map(k=>'<div class="field"><label for="ore-'+k+'">'+k.toUpperCase()+'</label><input id="ore-'+k+'" type="number" step="1" value="'+S[k]+'" '+(S.working?'disabled':'')+'></div>').join('')+'</div><div class="ore-region-file"><span>Région de ta position</span><strong id="ore-suggest">'+nearestRegion()+'</strong></div><div class="field"><label for="ore-radius">Rayon horizontal de recherche</label><select id="ore-radius" '+(S.working?'disabled':'')+'>'+[[64,'64 blocs'],[128,'128 blocs'],[256,'256 blocs'],[512,'512 blocs'],[1024,'1 024 blocs'],[0,'Toutes les régions choisies']].map(([v,n])=>'<option value="'+v+'" '+(S.radius===v?'selected':'')+'>'+n+'</option>').join('')+'</select></div><div class="ore-y-range"><div class="field"><label for="ore-minY">Y minimum</label><input id="ore-minY" type="number" min="-2048" max="2048" value="'+S.minY+'" '+(S.working?'disabled':'')+'></div><div class="field"><label for="ore-maxY">Y maximum</label><input id="ore-maxY" type="number" min="-2048" max="2048" value="'+S.maxY+'" '+(S.working?'disabled':'')+'></div></div></section></div>'+
  '<section class="panel ore-select"><div class="section-title"><h2>Minerais à chercher</h2><div class="ore-text-actions">'+button('Tous','all','','small ghost')+button('Aucun','none','','small ghost')+'</div></div><div class="ore-picks" id="ore-picks">'+picks()+'</div><div class="ore-scan-footer"><div><span id="ore-pick-count">'+S.chosen.size+'</span> type(s) de minerai sélectionné(s)</div><div class="ore-scan-actions">'+(S.working?button('Annuler','cancel','','danger'):button('◈ Analyser les régions','scan',S.files.length&&S.chosen.size?'':'disabled','primary'))+'</div></div><div id="ore-progress">'+progressMarkup()+'</div></section>'+
  '<div id="ore-results">'+resultsMarkup()+'</div></div>'}
 function resultsMarkup(){
  if(!S.result)return '<div class="ore-placeholder"><span>◈</span><h2>Prêt à explorer ?</h2><p>Les coordonnées exactes, la carte et les résultats apparaîtront ici après l’analyse.</p></div>';
  const r=S.result,found=r.rows.length/4,matches=S.sorted.length,nearest=matches?Math.sqrt(S.distances[S.sorted[0]]):NaN,selection=S.selected!==null?point(S.selected):null;
  const scanTypes=r.options.selected;
  return '<div class="ore-heading"><h2>Résultats de l’analyse</h2>'+button('Exporter CSV','export',!matches?'disabled':'','small ghost')+'</div>'+searchStatus()+
  '<div class="stats ore-stats"><div class="stat"><span class="stat-icon">◈</span><div><strong>'+number(found)+'</strong><small>Blocs trouvés</small></div></div><div class="stat"><span class="stat-icon">▦</span><div><strong>'+number(r.scanned)+'</strong><small>Chunks analysés</small></div></div><div class="stat"><span class="stat-icon">⌖</span><div><strong>'+fmtDist(nearest)+'</strong><small>Minerai le plus proche</small></div></div></div>'+
  (!r.sectionsRead?'<div class="ore-note warn"><strong>Aucune section de blocs reconnue dans la zone.</strong> Vérifie les fichiers du dossier region, ta position, le rayon et les limites Y. Ce résultat ne prouve pas l’absence de minerais.</div>':'<p class="source-note">Diagnostic : '+number(r.sectionsRead)+' sections de blocs · '+number(r.paletteEntries)+' entrées de palette reconnues.'+(!found?' Aucun bloc sélectionné trouvé dans les sections lues.':'')+'</p>')+
  (r.errors||r.noterrain||r.limit?'<div class="ore-note warn"><strong>Lecture incomplète.</strong> '+number(r.errors)+' erreur(s), '+number(r.noterrain)+' chunk(s) sans blocs. '+(r.missing?'Il manque '+r.missing+' fichier(s) .mcc. ':'')+(r.limit?'Limite de résultats atteinte. ':'')+'Les coordonnées affichées ne couvrent que les données effectivement lues.'+(r.warnings.length?'<details><summary>Détails des erreurs ('+r.warnings.length+(r.errors>r.warnings.length?' premières':'')+')</summary><ul>'+r.warnings.map(w=>'<li>'+H(w)+'</li>').join('')+'</ul></details>':'')+'</div>':'')+
  '<section class="panel ore-map-panel"><div class="section-title"><h2>Carte souterraine</h2><div class="ore-map-tools">'+button('−','zoom-out','aria-label="Dézoomer"','small')+button('+','zoom-in','aria-label="Zoomer"','small')+button('Centrer','fit','','small ghost')+button('Ma position','locate','','small ghost')+'</div></div><p class="sub">Vue de dessus X/Z · glisse pour déplacer, molette pour zoomer, clique sur un point.</p><div class="ore-map"><canvas id="ore-canvas" aria-label="Carte interactive des minerais"></canvas><div class="ore-compass"><b>N</b><span>↑</span><small>Z−</small></div><div class="ore-map-coords" id="ore-cursor">X / Z</div></div><div class="ore-map-legend"><span><span class="ore-self"></span> Ta position</span>'+scanTypes.filter(i=>r.counts[i]).map(i=>'<span><span class="ore-dot" style="background:'+TYPES[i].color+'"></span>'+H(TYPES[i].name)+'</span>').join('')+'<span><span class="ore-covered"></span> Chunk lu</span></div><div id="ore-map-selection">'+selectionMarkup(selection)+'</div></section>'+
  '<section class="panel ore-results-panel"><div class="section-title"><h2>Minerais à proximité</h2><span>'+number(matches)+' résultat(s)</span></div><div class="ore-outputs"><div class="ore-filter"><label for="ore-filter">Afficher</label><select id="ore-filter"><option value="all" '+(S.filter==='all'?'selected':'')+'>Tous les minerais analysés</option>'+scanTypes.map(i=>'<option value="'+i+'" '+(String(i)===S.filter?'selected':'')+'>'+H(TYPES[i].name)+' · '+number(r.counts[i])+'</option>').join('')+'</select></div><span class="ore-sort">Distance 3D croissante depuis X '+S.x+', Y '+S.y+', Z '+S.z+'</span></div><div id="ore-table">'+tableMarkup()+'</div></section>'+
  '<p class="source-note">Résultats des fichiers sélectionnés au moment de la sauvegarde, pas des chunks non générés. Les blocs sont affichés individuellement (pas regroupés en filons).</p>'
 }
 function selectionMarkup(p){return p?'<div class="ore-map-selection"><span class="ore-dot" style="background:'+TYPES[p.type].color+'"></span><strong>'+H(TYPES[p.type].name)+'</strong><span>'+labelPoint(p.x,p.y,p.z)+'</span><span>'+fmtDist(Math.sqrt(S.distances[p.i]))+'</span>'+button('Copier XYZ','copy','data-index="'+p.i+'"','small')+'</div>':'<div class="ore-map-selection muted">Clique sur un point ou une ligne de la liste pour l’inspecter.</div>'}
 const PAGE_SIZE=25;
 function tableMarkup(){
  let count=S.sorted.length,max=Math.max(1,Math.ceil(count/PAGE_SIZE));S.page=Math.max(1,Math.min(S.page,max));
  if(!count)return '<div class="empty"><h3>Aucun bloc correspondant</h3><p>Vérifie les fichiers, la hauteur, le rayon et les minerais choisis.</p></div>';
  let from=(S.page-1)*PAGE_SIZE;
  let rows=S.sorted.slice(from,from+PAGE_SIZE).map((id,j)=>{let p=point(id),t=TYPES[p.type];return '<tr class="'+(S.selected===id?'ore-selected-row':'')+'" data-ore-action="show" data-index="'+id+'" title="Afficher sur la carte"><td><span class="ore-row-icon" style="background:'+t.color+'"></span>'+H(t.name)+'</td><td class="coord">'+p.x+'</td><td class="coord">'+p.y+'</td><td class="coord">'+p.z+'</td><td>'+fmtDist(Math.sqrt(S.distances[id]))+'</td><td>'+button('Copier','copy','data-index="'+id+'"','small ghost')+'</td></tr>'}).join('');
  return '<div class="ore-table-wrap"><table class="ore-table"><thead><tr><th>Minerai</th><th>X</th><th>Y</th><th>Z</th><th>Distance</th><th>XYZ</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="pagination">'+button('Précédent','prev',S.page<=1?'disabled':'','small')+'<span>'+number(from+1)+'–'+number(Math.min(from+PAGE_SIZE,count))+' sur '+number(count)+'</span>'+button('Suivant','next',S.page>=max?'disabled':'','small')+'</div>';
 }
 function calcSorted(){
  if(!S.result){S.sorted=[];return}const a=S.result.rows,n=a.length/4;let d=new Float64Array(n),idx=[];
  for(let i=0,k=0;i<n;i++,k+=4){d[i]=(a[k]-S.x)**2+(a[k+1]-S.y)**2+(a[k+2]-S.z)**2;if(S.filter==='all'||a[k+3]===Number(S.filter))idx.push(i)}
  idx.sort((a,b)=>d[a]-d[b]||a-b);S.distances=d;S.sorted=idx;S.page=1;
 }
 function actualRefresh(){if(isOrePage()){let root=$('ore-root');root.outerHTML=page();mount()}}
 function refreshResults(){if(!isOrePage())return;const el=$('ore-results');if(el){el.innerHTML=resultsMarkup();mountMap()}}
 function updatePick(){if(!isOrePage())return;let p=$('ore-picks');if(p)p.innerHTML=picks();$('ore-pick-count').textContent=S.chosen.size;let b=$('ore-root').querySelector('[data-ore-action="scan"]');if(b)b.disabled=!S.files.length||!S.chosen.size}
 function setFiles(files,folder=false){
  if(S.working)return;
  let arr=Array.from(files).filter(f=>/^(?:r\.-?\d+\.-?\d+\.mca|c\.-?\d+\.-?\d+\.mcc)$/i.test(f.name));
  if(folder){const parents=new Set(arr.map(f=>f.webkitRelativePath?.split('/').slice(0,-1).join('/')||''));if(parents.size>1){S.warning='Sélectionne le dossier region d’une seule dimension, pas le dossier complet de ton monde.';actualRefresh();return}}
  if(!arr.some(f=>/\.mca$/i.test(f.name))){S.warning='Aucun fichier r.X.Z.mca valide. Ouvre le dossier region du monde.';actualRefresh();return}
  const keys=new Set();for(let f of arr){const k=f.name.toLowerCase();if(keys.has(k)){S.warning='Deux fichiers portent le même nom. Choisis une seule dimension à la fois.';actualRefresh();return}keys.add(k)}
  S.files=arr;S.warning='';S.result=null;S.sorted=[];S.selected=null;S.map=null;S.progress=null;actualRefresh();
 }
 function start(){
  if(!S.files.length||!S.chosen.size||S.working)return;
  if(S.minY>S.maxY){S.warning='Le Y minimum doit être inférieur ou égal au Y maximum.';actualRefresh();return}
  S.warning='';S.result=null;S.sorted=[];S.selected=null;S.map=null;S.progress=null;S.working=true;
  const options={x:S.x,y:S.y,z:S.z,radius:S.radius,minY:S.minY,maxY:S.maxY,selected:[...S.chosen]};
  try{const worker=new Worker(new URL('./ore-worker.js?v=2.2.0',document.baseURI));S.worker=worker;
   worker.onmessage=e=>{if(S.worker!==worker)return;const data=e.data;
    if(data.type==='progress'){S.progress=data;if(isOrePage())$('ore-progress').innerHTML=progressMarkup()}
    else if(data.type==='error'){S.warning=data.message;S.working=false;S.worker=null;worker.terminate();actualRefresh()}
    else if(data.type==='result'){S.result=data;S.working=false;S.worker=null;worker.terminate();S.filter='all';calcSorted();actualRefresh()}
   };
   worker.onerror=()=>{if(S.worker!==worker)return;S.warning='Impossible de lancer l’analyse. Utilise un navigateur récent et ouvre le site via GitHub Pages ou un serveur local.';S.working=false;S.worker=null;worker.terminate();actualRefresh()};
   worker.postMessage({type:'scan',files:S.files,options});actualRefresh();
  }catch(e){S.warning='Analyse impossible : '+e.message;S.working=false;S.worker=null;actualRefresh()}
 }
 function copyPoint(i){if(!S.result||i<0||i>=S.result.rows.length/4)return;const p=point(i),str=p.x+' '+p.y+' '+p.z;
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(str).then(()=>notify('Coordonnées copiées : '+str)).catch(()=>window.prompt('Copie les coordonnées XYZ :',str));else window.prompt('Copie les coordonnées XYZ :',str)
 }
 function notify(message){if(typeof toast==='function')toast(message)}
 function csv(){if(!S.result||!S.sorted.length)return;let parts=['Minerai;X;Y;Z;Distance_blocs\n'],chunk=[];for(let i of S.sorted){let p=point(i);chunk.push(TYPES[p.type].name+';'+p.x+';'+p.y+';'+p.z+';'+Math.sqrt(S.distances[i]).toFixed(2)+'\n');if(chunk.length===10000){parts.push(chunk.join(''));chunk=[]}}parts.push(chunk.join(''));let url=URL.createObjectURL(new Blob(['\ufeff',...parts],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='questforge-minerais.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notify('Coordonnées exportées en CSV.')}
 let resizeObserver=null,raf=0;
 function getCanvas(){return $('ore-canvas')}
 function dimensions(c){let rect=c.getBoundingClientRect();return {w:Math.max(1,rect.width),h:Math.max(1,rect.height),rect}}
 function fit(c=getCanvas()){if(!S.result||!c)return;const {w,h}=dimensions(c);let b=S.result.bounds;if(!b)b=[S.x-32,S.z-32,S.x+32,S.z+32];let minX=Math.min(b[0],S.x),minZ=Math.min(b[1],S.z),maxX=Math.max(b[2],S.x),maxZ=Math.max(b[3],S.z);S.map={x:(minX+maxX)/2,z:(minZ+maxZ)/2,scale:Math.max(.0005,Math.min(24,(w-54)/Math.max(16,maxX-minX+1),(h-54)/Math.max(16,maxZ-minZ+1)))};scheduleDraw()}
 function scheduleDraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
 function draw(){
  let c=getCanvas();if(!c||!S.result)return;let {w,h}=dimensions(c);if(!S.map)fit(c);if(!S.map)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);let pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph}
  let ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#111913';ctx.fillRect(0,0,w,h);
  let m=S.map,scale=m.scale,px=x=>(x-m.x)*scale+w/2,pz=z=>(z-m.z)*scale+h/2;
  let left=m.x-w/2/scale,right=m.x+w/2/scale,top=m.z-h/2/scale,bottom=m.z+h/2/scale;
  const cks=S.result.chunks;ctx.fillStyle='#2e493333';ctx.strokeStyle='#4d72523a';ctx.lineWidth=1;
  for(let i=0;i<cks.length;i+=2){let x=cks[i]*16,z=cks[i+1]*16;if(x+16<left||x>right||z+16<top||z>bottom)continue;let a=px(x),b=pz(z),s=16*scale;ctx.fillRect(a,b,s,s);if(s>=8)ctx.strokeRect(a+.5,b+.5,s,s)}
  let step=16;while(step*scale<54)step*=2;while(step*scale>180&&step>1)step/=2;ctx.strokeStyle='#54655355';ctx.fillStyle='#91a292';ctx.font='11px system-ui';ctx.lineWidth=1;
  for(let x=Math.floor(left/step)*step;x<=right;x+=step){let a=px(x);ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,h);ctx.stroke();ctx.fillText(String(x),a+3,13)}
  for(let z=Math.floor(top/step)*step;z<=bottom;z+=step){let b=pz(z);ctx.beginPath();ctx.moveTo(0,b);ctx.lineTo(w,b);ctx.stroke();ctx.fillText(String(z),4,b-3)}
  let a=S.result.rows,stepPoint=Math.max(1,Math.ceil(S.sorted.length/120000)),sz=Math.max(2.1,Math.min(6,scale*0.75));
  // Map sampling for very large datasets is only visual; full coordinates are retained in the table/CSV.
  for(let j=0;j<S.sorted.length;j+=stepPoint){let i=S.sorted[j]*4,x=a[i],z=a[i+2];if(x<left||x>right||z<top||z>bottom)continue;ctx.fillStyle=TYPES[a[i+3]].color;ctx.globalAlpha=.85;ctx.fillRect(px(x)-sz/2,pz(z)-sz/2,sz,sz)}
  ctx.globalAlpha=1;
  let xx=px(S.x),zz=pz(S.z);if(xx>=-20&&xx<=w+20&&zz>=-20&&zz<=h+20){ctx.strokeStyle='#f7faf1';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(xx,zz,7,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(xx-12,zz);ctx.lineTo(xx+12,zz);ctx.moveTo(xx,zz-12);ctx.lineTo(xx,zz+12);ctx.stroke()}
  if(S.selected!==null){let p=point(S.selected),x=px(p.x),z=pz(p.z);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,z,10,0,Math.PI*2);ctx.stroke()}
  let bar=step*scale;ctx.strokeStyle='#d3e2cc';ctx.strokeRect(w-bar-17,h-17,bar,4);ctx.fillStyle='#c8d8c6';ctx.textAlign='right';ctx.fillText(step+' blocs',w-17,h-23);ctx.textAlign='left';
  if(stepPoint>1){ctx.fillStyle='#c5d2c2';ctx.fillText('Aperçu échantillonné · liste complète',8,h-12)}
 }
 function setSelected(id,center=false){if(!S.result||id<0||id>=S.result.rows.length/4)return;S.selected=id;if(center){let p=point(id);if(!S.map)fit();if(S.map){S.map.x=p.x;S.map.z=p.z;S.map.scale=Math.max(S.map.scale,3)}}if($('ore-map-selection'))$('ore-map-selection').innerHTML=selectionMarkup(point(id));if($('ore-table'))$('ore-table').innerHTML=tableMarkup();scheduleDraw()}
 function zoom(factor,anchor=null){let c=getCanvas();if(!S.map||!c)return;let m=S.map,{w,h}=dimensions(c),old=m.scale,scale=Math.max(.0005,Math.min(40,old*factor));if(anchor){const xx=anchor.x-w/2,zz=anchor.y-h/2;m.x+=xx/old-xx/scale;m.z+=zz/old-zz/scale}m.scale=scale;scheduleDraw()}
 function mountMap(){
  const c=getCanvas();if(resizeObserver){resizeObserver.disconnect();resizeObserver=null}if(!c||!S.result)return;
  if(!S.map)fit(c);if(typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(()=>scheduleDraw());resizeObserver.observe(c)}
  c.onwheel=e=>{e.preventDefault();let r=c.getBoundingClientRect();zoom(e.deltaY<0?1.2:1/1.2,{x:e.clientX-r.left,y:e.clientY-r.top})};
  c.onpointerdown=e=>{if(!S.map)return;S.drag={x:e.clientX,y:e.clientY,mx:S.map.x,mz:S.map.z,moved:false};c.setPointerCapture?.(e.pointerId);c.classList.add('panning')};
  c.onpointermove=e=>{if(!S.map)return;let {w,h,rect}=dimensions(c),x=Math.round(S.map.x+(e.clientX-rect.left-w/2)/S.map.scale),z=Math.round(S.map.z+(e.clientY-rect.top-h/2)/S.map.scale);if($('ore-cursor'))$('ore-cursor').textContent='X '+x+' · Z '+z;
    if(S.drag){let dx=e.clientX-S.drag.x,dy=e.clientY-S.drag.y;if(Math.abs(dx)+Math.abs(dy)>4){S.drag.moved=true;S.map.x=S.drag.mx-dx/S.map.scale;S.map.z=S.drag.mz-dy/S.map.scale;scheduleDraw()}}};
  c.onpointerup=e=>{if(!S.drag||!S.map)return;let old=S.drag;S.drag=null;c.classList.remove('panning');if(old.moved)return;let {w,h,rect}=dimensions(c),x=S.map.x+(e.clientX-rect.left-w/2)/S.map.scale,z=S.map.z+(e.clientY-rect.top-h/2)/S.map.scale,tol=(11/S.map.scale)**2,best=-1,bestD=tol;
    for(let i of S.sorted){let k=i*4,a=S.result.rows,d=(a[k]-x)**2+(a[k+2]-z)**2;if(d<bestD||(d===bestD&&best>=0&&S.distances[i]<S.distances[best])){best=i;bestD=d}}
    if(best>=0)setSelected(best)};
  c.onpointercancel=()=>{S.drag=null;c.classList.remove('panning')};
  scheduleDraw();
 }
 function mount(){
  if(!isOrePage())return;
  let drop=$('ore-drop');if(drop){drop.ondragover=e=>{e.preventDefault();if(!S.working)drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');setFiles(e.dataTransfer.files)}}
  mountMap();
 }
 document.addEventListener('change',e=>{
  let t=e.target;if(!t.id?.startsWith('ore-'))return;
  if(t.id==='ore-file-input'||t.id==='ore-folder-input'){setFiles(t.files,t.id==='ore-folder-input');return}
  let k=t.id.slice(4);
  if(['x','y','z','minY','maxY'].includes(k)){let min=['x','z'].includes(k)?-30000000:-2048,max=['x','z'].includes(k)?30000000:2048;S[k]=nInput(t.value,min,max,S[k]);t.value=S[k];if($('ore-suggest'))$('ore-suggest').textContent=nearestRegion();if(S.result){calcSorted();refreshResults()}return}
  if(k==='radius'){S.radius=Number(t.value);if(S.result)refreshResults();return}
  if(k==='filter'){S.filter=t.value;S.selected=null;calcSorted();refreshResults()}
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ore-action]');if(!b||b.disabled)return;e.preventDefault();const action=b.dataset.oreAction,id=Number(b.dataset.index);
  switch(action){
   case 'files':if(!S.working)$('ore-file-input').click();break;
   case 'folder':if(!S.working)$('ore-folder-input').click();break;
   case 'pick':{if(S.working)break;const i=Number(b.dataset.kind);if(S.chosen.has(i))S.chosen.delete(i);else S.chosen.add(i);updatePick();if(S.result)refreshResults();break}
   case 'all':if(!S.working){S.chosen=new Set(TYPES.map((_,i)=>i));updatePick();if(S.result)refreshResults()}break;
   case 'none':if(!S.working){S.chosen.clear();updatePick();if(S.result)refreshResults()}break;
   case 'scan':start();break;
   case 'cancel':if(S.worker){S.worker.terminate();S.worker=null;S.working=false;S.warning='Analyse interrompue. Relance-la quand tu veux.';S.progress=null;actualRefresh()}break;
   case 'export':csv();break;
   case 'prev':S.page--;if($('ore-table'))$('ore-table').innerHTML=tableMarkup();break;
   case 'next':S.page++;if($('ore-table'))$('ore-table').innerHTML=tableMarkup();break;
   case 'copy':copyPoint(id);break;
   case 'show':setSelected(id,true);break;
   case 'zoom-in':zoom(1.35);break;
   case 'zoom-out':zoom(1/1.35);break;
   case 'fit':fit();break;
   case 'locate':if(S.map){S.map.x=S.x;S.map.z=S.z;S.map.scale=Math.max(S.map.scale,2);scheduleDraw()}break;
  }
 });
 window.QuestforgeOre={page,mount,getPosition:()=>({x:S.x,y:S.y,z:S.z,radius:S.radius}),applyPosition:(p)=>{if(S.working)return false;S.x=nInput(p.x,-30000000,30000000,S.x);S.y=nInput(p.y,-2048,2048,S.y);S.z=nInput(p.z,-30000000,30000000,S.z);if([0,64,128,256,512,1024].includes(p.radius))S.radius=p.radius;if(S.result){calcSorted();if(isOrePage())actualRefresh()}return true}};
})();
