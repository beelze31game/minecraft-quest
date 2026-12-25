/* Beginner-friendly instructions, Java 26.1+ and older saves. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const H=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const PATH='%appdata%\\.minecraft\\saves';
 const DIMENSIONS={
   overworld:{name:'Overworld (monde normal)', modern:['dimensions','minecraft','overworld','region'],old:['region']},
   the_nether:{name:'Nether',modern:['dimensions','minecraft','the_nether','region'],old:['DIM-1','region']},
   the_end:{name:'End',modern:['dimensions','minecraft','the_end','region'],old:['DIM1','region']}
 };
 const steps=[
  'Noter ma position XYZ et quitter mon monde',
  'Ouvrir mon dossier saves',
  'Trouver le dossier region de mon monde',
  'Sélectionner le dossier region dans Ore Finder',
  'Lancer l’analyse et copier des coordonnées'
 ];
 let state={checked:[],dimension:'overworld',version:'modern',advanced:false,x:0,y:-59,z:0,radius:256,positionInitialized:false};
 try{let raw=JSON.parse(localStorage.getItem('questforge-guide-v1'));if(Array.isArray(raw))state.checked=steps.map((_,i)=>Boolean(raw[i]))}catch{}
 const guideBtn=(label,action,attrs='',cls='')=>'<button type="button" class="btn '+cls+'" data-guide-action="'+action+'" '+attrs+'>'+label+'</button>';
 function pathParts(){return DIMENSIONS[state.dimension][state.version]}
 function pathRel(){return pathParts().join('\\')}
 function folderTree(){
  let nodes=['saves','Ton monde',...pathParts()];
  return '<div class="guide-path-tree" aria-label="Arborescence du dossier à ouvrir">'+nodes.map((n,i)=>'<div class="guide-tree-row '+(i===nodes.length-1?'target':'')+'" style="--depth:'+Math.min(i,5)+'"><span class="guide-tree-branch">'+(i?'└':'')+'</span><span class="guide-folder-ico" aria-hidden="true">▰</span><span>'+H(n)+'</span>'+(i===nodes.length-1?'<span class="guide-tree-target">À choisir</span>':'')+'</div>').join('')+'<div class="guide-tree-row guide-minor" style="--depth:'+Math.min(nodes.length,5)+'"><span class="guide-tree-branch">├</span><span>▤</span><code>r.0.0.mca</code></div><div class="guide-tree-row guide-minor" style="--depth:'+Math.min(nodes.length,5)+'"><span class="guide-tree-branch">└</span><span>▤</span><code>r.-1.0.mca</code></div></div>';
 }
 function plannedRegions(){
  const {x,z,radius}=state,main='r.'+Math.floor(x/512)+'.'+Math.floor(z/512)+'.mca';
  if(radius===0)return {main,files:[]};
  let files=[];for(let rx=Math.floor((x-radius)/512);rx<=Math.floor((x+radius)/512);rx++){for(let rz=Math.floor((z-radius)/512);rz<=Math.floor((z+radius)/512);rz++){
   let x0=rx*512,z0=rz*512,dx=Math.max(x0-x,0,x-(x0+511)),dz=Math.max(z0-z,0,z-(z0+511));
   if(dx*dx+dz*dz<=radius*radius)files.push({name:'r.'+rx+'.'+rz+'.mca',d:dx*dx+dz*dz})
  }}
  files.sort((a,b)=>(a.name===main?-1:0)-(b.name===main?-1:0)||a.d-b.d||a.name.localeCompare(b.name));return {main,files:files.map(f=>f.name)}
 }
 function regionResult(){
  const {main,files}=plannedRegions();
  return '<div class="guide-region-result"><span>Fichier qui contient ta position</span><div class="guide-region-main"><code>'+H(main)+'</code>'+guideBtn('Copier','copy-main','','small')+'</div>'+(state.radius?'<div class="guide-region-list"><span>Fichiers utiles pour un rayon de '+state.radius+' blocs ('+files.length+' région'+(files.length>1?'s':'')+')</span><div class="guide-file-tags">'+files.map(f=>'<code>'+H(f)+'</code>').join('')+'</div><p>Choisis ceux qui existent dans ton dossier (<code>.mcc</code> aussi s’il y en a). Un fichier absent peut correspondre à une zone non générée.</p>'+guideBtn('Copier la liste','copy-list','','small ghost')+'</div>':'<p class="sub">Tu as choisi toutes les régions : sélectionne le dossier entier.</p>')+'</div>'
 }
 function checkedCount(){return steps.filter((_,i)=>state.checked[i]).length}
 function check(i){return '<label class="guide-check"><input type="checkbox" id="guide-check-'+i+'" data-check="'+i+'" '+(state.checked[i]?'checked':'')+'><span>'+H(steps[i])+'</span></label>'}
 function step(n,title,content){return '<section class="panel guide-step"><div class="guide-step-top"><span class="guide-number">'+(n+1)+'</span><h2>'+H(title)+'</h2></div>'+content+'<div class="guide-step-footer">'+check(n)+'</div></section>'}
 function page(){
  if(!state.positionInitialized&&window.QuestforgeOre?.getPosition){Object.assign(state,window.QuestforgeOre.getPosition());state.positionInitialized=true}
  return '<div id="guide-root"><div class="page-heading"><div><h1>Tutoriel Ore Finder</h1><p class="sub">Trouve les fichiers de ton monde, étape par étape · Windows PC · Minecraft Java.</p></div><button class="btn primary" data-view="ore">Ouvrir Ore Finder</button></div>'+
  '<div class="panel guide-progress-panel"><div class="guide-progress-top"><div><h2>Mon guide de démarrage</h2><p class="sub">Coche chaque étape une fois terminée.</p></div><strong id="guide-progress-label">'+checkedCount()+' / 5</strong></div><div class="meter" role="progressbar" aria-valuenow="'+checkedCount()+'" aria-valuemax="5"><div id="guide-progress-meter" style="width:'+checkedCount()/5*100+'%"></div></div><div class="guide-privacy"><span class="world-dot"></span> Tu ne modifies aucun fichier Minecraft : Ore Finder les lit seulement sur ton ordinateur.</div></div>'+
  '<div class="guide-steps">'+
  step(0,'Noter tes coordonnées et sauvegarder','<div class="guide-step-body"><div><ol><li>Dans ton monde, appuie sur <kbd>F3</kbd> (ou <kbd>Fn</kbd> + <kbd>F3</kbd> si nécessaire).</li><li>Note les trois valeurs de la ligne <b>XYZ</b> ou <b>Block</b>.</li><li>Appuie sur <kbd>Échap</kbd> puis <b>Save and Quit to Title</b> (Sauvegarder et quitter). Attends le retour au menu.</li></ol><p class="guide-tip">Le monde doit être sauvegardé avant l’analyse, sinon les fichiers peuvent être en retard sur ce que tu vois en jeu.</p></div><div class="guide-example"><span class="guide-example-label">EXEMPLE DE POSITION</span><div class="guide-coord-preview"><div><span>X</span><strong>124</strong></div><div><span>Y</span><strong>−59</strong></div><div><span>Z</span><strong>−260</strong></div></div><span class="caption">Utilise tes propres coordonnées, pas celles de cet exemple.</span></div></div>')+
  step(1,'Ouvrir les sauvegardes Minecraft','<div class="guide-step-body"><div><ol><li>Appuie sur <kbd>Windows</kbd> + <kbd>R</kbd>.</li><li>Copie le chemin ci-dessous et colle-le dans la fenêtre Exécuter avec <kbd>Ctrl</kbd> + <kbd>V</kbd>.</li><li>Appuie sur <kbd>Entrée</kbd>. L’Explorateur de fichiers s’ouvre sur tes mondes.</li></ol><div class="guide-copy"><code>'+H(PATH)+'</code>'+guideBtn('Copier le chemin','copy-path','','small primary')+'</div></div><div class="guide-example"><div class="guide-window-top"><span class="guide-window-dot"></span><strong>Exécuter</strong></div><p class="caption">Ouvrir :</p><div class="guide-fake-input">'+H(PATH)+'</div><div class="guide-fake-buttons"><span>OK</span><span>Annuler</span></div><span class="caption">Aperçu de la manipulation</span></div></div><details class="guide-details"><summary>Le dossier ne s’ouvre pas ?</summary><p>Si tu utilises un autre launcher, une installation personnalisée ou un modpack, ouvre le launcher Minecraft → Installations → l’icône du dossier de ton installation → <code>saves</code>. Sélectionne ensuite ton monde.</p></details>')+
  step(2,'Trouver le bon dossier region','<div class="guide-step-body"><div><ol><li>Double-clique sur le dossier qui correspond à ton monde solo.</li><li>Dans Java <b>26.4.1</b>, ouvre les dossiers dans l’ordre indiqué à droite.</li><li>Arrête-toi dans <code>region</code>. Tu verras les fichiers <code>r.X.Z.mca</code>.</li></ol><div class="guide-selectors"><div class="field"><label for="guide-dimension">Dimension</label><select id="guide-dimension">'+Object.entries(DIMENSIONS).map(([v,d])=>'<option value="'+v+'" '+(v===state.dimension?'selected':'')+'>'+H(d.name)+'</option>').join('')+'</select></div><div class="field"><label for="guide-version">Version du dossier</label><select id="guide-version"><option value="modern" '+(state.version==='modern'?'selected':'')+'>Java 26.1 et plus récent</option><option value="old" '+(state.version==='old'?'selected':'')+'>Ancienne structure de sauvegarde</option></select></div></div><div class="guide-copy"><code id="guide-relative-path">'+H(pathRel())+'</code>'+guideBtn('Copier','copy-relative','','small')+'</div><p class="guide-tip">Depuis Java 26.1, les dimensions ont été déplacées dans <code>dimensions/minecraft</code>. Si tu joues sur un ancien monde non migré, choisis l’ancienne structure.</p></div><div id="guide-tree">'+folderTree()+'</div></div><div class="guide-note"><b>Important :</b> ne choisis pas <code>entities</code>, <code>poi</code>, ni <code>level.dat</code>. Pour connaître les minerais, seul le dossier <code>region</code> de la dimension choisie est utile.</div>')+
  step(3,'Sélectionner les fichiers dans la vue 5','<div class="guide-step-body"><div><ol><li>Ouvre <b>Ore Finder</b> dans le menu.</li><li>Dans « Fichiers du monde », clique sur <b>Choisir le dossier</b>.</li><li>Sélectionne le dossier <code>region</code> que tu viens de trouver, puis confirme la sélection dans la fenêtre de ton navigateur.</li></ol><p class="guide-tip">C’est le plus simple : le site choisit les chunks utiles selon ton rayon de recherche. Tu peux aussi sélectionner plusieurs fichiers <code>.mca</code> avec <kbd>Ctrl</kbd>, et les éventuels <code>.mcc</code> du même dossier.</p><button class="btn small primary" data-view="ore">Ouvrir Ore Finder</button></div><div class="guide-example"><span class="guide-example-label">APERÇU DE LA VUE 5</span><div class="guide-drop-mock"><span>⇧</span><b>Fichiers du monde</b><div><span class="guide-mock-btn">Choisir les fichiers</span><span class="guide-mock-btn highlighted">Choisir le dossier</span></div></div><p class="caption">Choisis un seul dossier region à la fois.</p></div></div>')+
  step(4,'Analyser et trouver les diamants','<div class="guide-step-body"><div><ol><li>Entre tes coordonnées <b>X, Y, Z</b> notées à l’étape 1.</li><li>Garde <b>Diamant</b> sélectionné et choisis un rayon de <b>256 blocs</b>.</li><li>Clique sur <b>Analyser les régions</b>. Attends que l’analyse soit terminée.</li><li>La liste « Minerais à proximité » affiche les coordonnées du plus proche au plus éloigné. Clique sur <b>Copier</b> pour récupérer XYZ.</li></ol></div><div class="guide-example"><span class="guide-example-label">EXEMPLE DE RÉSULTAT</span><div class="guide-result-mock"><span class="guide-diamond" aria-hidden="true">◆</span><div><b>Diamant</b><code>X 128 · Y -58 · Z -263</code><small>5,1 blocs</small></div><span class="guide-mock-btn highlighted">Copier</span></div><span class="caption">Coordonnées fictives, uniquement pour expliquer.</span></div></div>')+'</div>'+
  '<section class="panel guide-calculator"><div class="section-title"><h2>Option : trouver précisément les fichiers .mca</h2>'+guideBtn(state.advanced?'Masquer':'Ouvrir','advanced','','small ghost')+'</div><p class="sub">Si tu préfères ne pas sélectionner tout le dossier region, utilise ce calculateur.</p><div id="guide-calc-panel" '+(state.advanced?'':'hidden')+'><div class="guide-calc-grid"><div><div class="ore-coords">'+['x','y','z'].map(k=>'<div class="field"><label for="guide-'+k+'">'+k.toUpperCase()+'</label><input id="guide-'+k+'" type="number" step="1" value="'+state[k]+'"></div>').join('')+'</div><div class="field"><label for="guide-radius">Rayon de recherche</label><select id="guide-radius">'+[[64,'64 blocs'],[128,'128 blocs'],[256,'256 blocs'],[512,'512 blocs'],[1024,'1 024 blocs'],[0,'Toutes les régions']].map(([v,label])=>'<option value="'+v+'" '+(state.radius===v?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+guideBtn('Utiliser ces coordonnées dans Ore Finder','transfer','','primary')+'</div><div id="guide-region-result">'+regionResult()+'</div></div></div></section>'+
  '<section class="panel guide-faq"><h2>Si quelque chose ne fonctionne pas</h2><details class="guide-details"><summary>Je ne vois aucun fichier .mca</summary><p>Vérifie que tu es bien dans le dossier <code>dimensions/minecraft/overworld/region</code> pour Java 26.1+, et que ton monde a déjà été sauvegardé. Si Windows masque les extensions, les noms peuvent apparaître sous la forme <code>r.0.0</code>.</p></details><details class="guide-details"><summary>Ore Finder ne trouve aucun diamant</summary><p>Vérifie ta dimension, tes coordonnées, le rayon et l’altitude Y minimum et maximum. Choisis d’autres fichiers adjacents si la zone recherchée dépasse les fichiers sélectionnés. Les diamants non générés et ceux déjà minés ne sont pas détectés.</p></details><details class="guide-details"><summary>Pourquoi le jeu est-il différent des résultats ?</summary><p>Ferme le monde et sélectionne à nouveau les fichiers après avoir joué. Les résultats décrivent la sauvegarde lue, pas les changements en direct. Les avertissements d’analyse indiquent les données qui n’ont pas pu être lues.</p></details><details class="guide-details"><summary>Est-ce que cela supprime ma sauvegarde ou mes quêtes ?</summary><p>Non. La lecture des régions ne modifie pas ton monde. Les quêtes, quantités, favoris et historiques utilisent toujours le stockage local de Questforge. Tu peux exporter ta sauvegarde JSON dans Paramètres par précaution.</p></details></section>'+
  '<div class="guide-finish"><button class="btn primary" data-view="ore">Je suis prêt, ouvrir Ore Finder</button>'+guideBtn('Recommencer le tutoriel','reset','','ghost')+'</div><p class="source-note">Chemins vérifiés : <a href="https://help.minecraft.net/hc/en-us/articles/360053272471-Transfer-a-Minecraft-Java-Edition-World-to-a-New-Device-" target="_blank" rel="noopener noreferrer">Minecraft Help</a> · <a href="https://feedback.minecraft.net/hc/en-us/articles/44551668333837-Minecraft-Java-Edition-26-1" target="_blank" rel="noopener noreferrer">Changements de stockage Java 26.1</a>.</p></div>';
 }
 function mount(){}
 function refresh(){let el=$('guide-root');if(el)el.outerHTML=page()}
 function updateProgress(){let label=$('guide-progress-label'),meter=$('guide-progress-meter');if(label)label.textContent=checkedCount()+' / 5';if(meter){meter.style.width=checkedCount()/5*100+'%';meter.parentElement?.setAttribute('aria-valuenow',String(checkedCount()))}}
 function updatePaths(){let tree=$('guide-tree'),path=$('guide-relative-path');if(tree)tree.innerHTML=folderTree();if(path)path.textContent=pathRel()}
 function updateCalc(){let el=$('guide-region-result');if(el)el.innerHTML=regionResult()}
 function say(message){if(typeof toast==='function')toast(message)}
 function copy(text){if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>say('Copié dans le presse-papiers.')).catch(()=>window.prompt('Copie ce texte :',text));else window.prompt('Copie ce texte :',text)}
 function save(){try{localStorage.setItem('questforge-guide-v1',JSON.stringify(state.checked))}catch{}}
 document.addEventListener('change',e=>{
  let t=e.target;if(!t.id?.startsWith('guide-'))return;
  if(t.id.startsWith('guide-check-')){state.checked[Number(t.dataset.check)]=t.checked;save();updateProgress();return}
  if(t.id==='guide-dimension'&&DIMENSIONS[t.value]){state.dimension=t.value;updatePaths();return}
  if(t.id==='guide-version'&&['modern','old'].includes(t.value)){state.version=t.value;updatePaths();return}
  if(t.id==='guide-radius'){state.radius=Number(t.value);updateCalc();return}
 });
 document.addEventListener('input',e=>{
  let t=e.target;if(!['guide-x','guide-y','guide-z'].includes(t.id))return;let k=t.id.slice(6),n=Number(t.value);if(t.value!==''&&Number.isFinite(n)){let limit=k==='y'?2048:30000000;state[k]=Math.max(-limit,Math.min(limit,Math.floor(n)));updateCalc()}
 });
 document.addEventListener('click',e=>{
  let el=e.target.closest('[data-guide-action]');if(!el||el.disabled)return;e.preventDefault();
  switch(el.dataset.guideAction){
   case 'copy-path':copy(PATH);break;
   case 'copy-relative':copy(pathRel());break;
   case 'copy-main':copy(plannedRegions().main);break;
   case 'copy-list':copy(plannedRegions().files.join('\n'));break;
   case 'advanced':state.advanced=!state.advanced;refresh();break;
   case 'transfer':if(window.QuestforgeOre?.applyPosition(state)){if(typeof navigate==='function')navigate('ore');say('Position et rayon copiés dans Ore Finder.')}else say('Attends la fin de l’analyse en cours.');break;
   case 'reset':state.checked=[];save();refresh();break;
  }
 });
 window.QuestforgeGuide={page,mount};
})();
