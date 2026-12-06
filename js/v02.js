const M=window.M4M,$=id=>document.getElementById(id);
const el=(tag,props={},html='')=>Object.assign(document.createElement(tag),props,{innerHTML:html});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* Tooltips */
const tips={projectTitle:'Name of the whole production. Used for the exported file name.',guideBtn:'Open the production guide and standard workflow.',importProjectBtn:'Load a .m4m.json project file from your computer.',exportProjectBtn:'Save the full project, with embedded assets, as a .m4m.json file. Do this at the end of every session.',previewBtn:'Play every scene in order using each scene length, transition and sound.',newSceneBtn:'Add a new scene after the last one.',selectTool:'Click an element in the viewport to select and edit it.',orbitTool:'Drag in the viewport to look around the scene.',resetViewBtn:'Return the editing camera to its default position.',zoomInBtn:'Move the camera closer.',zoomOutBtn:'Move the camera back.',sceneName:'Working name of this scene.',sceneIntent:'One sentence: what should the viewer feel or understand here? Write this before building.',sceneDuration:'How long this scene plays in sequence preview, in seconds.',sceneTransition:'How this scene appears when it follows the previous one.',audioBtn:'Attach one looping sound or music file to this scene.',audioVol:'Playback volume for this scene sound.',backgroundColor:'Background and fog colour.',fogAmount:'Depth haze. Higher values hide distant layers.',addImageBtn:'Import an approved image and place it as a 2.5D layer. Also saves it to the asset library.',addOrbBtn:'Add a luminous 3D object.',addLightBtn:'Add a point light to shape the atmosphere.',addTextBtn:'Add a spatial marker to note where something belongs.',elementName:'Name of the selected element.',posX:'Left / right position.',posY:'Up / down position.',posZ:'Depth. Lower values sit further from the camera.',scaleX:'Width multiplier.',scaleY:'Height multiplier.',scaleZ:'Depth multiplier.',motionPreset:'Reusable movement applied to this element.',motionSpeed:'Speed of the motion preset.',elementOpacity:'Transparency of the element.',deleteElementBtn:'Remove the selected element from this scene.',addSceneBtn:'Add a new scene after the last one.'};
for(const k in tips){const n=$(k);if(n)n.title=tips[k]}
$('particlesToggle').closest('label').title='Fine drifting particles for atmosphere. Turn off for a cleaner image or better performance.';

/* Scene plan (intention, length, transition, sound) */
const plan=el('section',{className:'inspector-section'},`<div class="section-title"><h3>Scene plan</h3><span class="section-number">00</span></div>
<label class="field-label" for="sceneIntent">Intention</label><textarea class="text-field" id="sceneIntent" rows="3" placeholder="What should the viewer feel or understand here?"></textarea>
<div class="field-row"><div><label class="field-label" for="sceneDuration">Length (s)</label><input class="text-field" type="number" id="sceneDuration" min="2" max="600" step="1"></div>
<div><label class="field-label" for="sceneTransition">Transition in</label><select class="text-field" id="sceneTransition"><option value="fade">Fade</option><option value="dissolve">Slow dissolve</option><option value="cut">Cut</option></select></div></div>
<label class="field-label">Scene sound</label><div class="field-row"><button class="button secondary" id="audioBtn">＋ Add sound</button><button class="button quiet" id="audioClear">Remove</button></div>
<p class="helper-copy" id="audioInfo"></p><label class="field-label" for="audioVol">Volume</label><input type="range" id="audioVol" min="0" max="1" step=".05" value=".8">`);
document.querySelector('.inspector-scroll').prepend(plan);
const audioIn=el('input',{type:'file',accept:'audio/*',hidden:true});document.body.append(audioIn);
const S=()=>M.scene;
function sync(){const s=S();$('sceneIntent').value=s.intention||'';$('sceneDuration').value=s.duration;$('sceneTransition').value=s.transition||'fade';
 $('audioInfo').textContent=s.audio?`Sound: ${s.audio.name}`:'No sound for this scene.';$('audioVol').value=s.audio?.volume??.8;renderAssets()}
$('sceneIntent').oninput=e=>{S().intention=e.target.value;M.save()};
$('sceneDuration').onchange=e=>{S().duration=Math.max(2,Math.min(600,Number(e.target.value)||12));M.labels()};
$('sceneTransition').onchange=e=>{S().transition=e.target.value;M.save()};
$('audioBtn').onclick=()=>audioIn.click();
audioIn.onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>8e6&&!confirm('This sound is over 8 MB and will make the project file large. Continue?'))return;
 const r=new FileReader();r.onload=()=>{S().audio={name:f.name,src:r.result,volume:.8};M.save();sync();M.notify('Sound added')};r.readAsDataURL(f)};
$('audioClear').onclick=()=>{S().audio=null;M.save();sync()};
$('audioVol').oninput=e=>{if(S().audio){S().audio.volume=Number(e.target.value);M.save()}};

/* Scene management */
const tools=el('div',{className:'scene-tools'},`<button class="button quiet" data-a="up" title="Move this scene earlier in the sequence">↑ Earlier</button><button class="button quiet" data-a="down" title="Move this scene later in the sequence">↓ Later</button><button class="button quiet" data-a="dup" title="Copy this scene and all its elements">Duplicate</button><button class="button danger" data-a="del" title="Delete this scene permanently">Delete</button>`);
$('addSceneBtn').after(tools);
tools.onclick=e=>{const a=e.target.dataset?.a;if(!a)return;const L=M.project.scenes,i=L.indexOf(S());
 if(a==='up'&&i>0)[L[i-1],L[i]]=[L[i],L[i-1]];
 else if(a==='down'&&i<L.length-1)[L[i+1],L[i]]=[L[i],L[i+1]];
 else if(a==='dup'){const c=JSON.parse(JSON.stringify(S()));c.id='scene_'+Date.now();c.name+=' copy';c.elements.forEach(x=>x.id='el_'+Math.random().toString(36).slice(2,9));L.splice(i+1,0,c);return M.switchScene(c.id)}
 else if(a==='del'){if(L.length<2)return M.notify('A project needs at least one scene');if(!confirm(`Delete scene "${S().name}"?`))return;L.splice(i,1);return M.switchScene(L[Math.min(i,L.length-1)].id)}
 M.refresh()};

/* Asset library */
const lib=el('div',{className:'asset-lib'},`<div class="section-label">ASSET LIBRARY <span id="assetCount">00</span></div><div id="assetList" class="asset-list"></div><button class="button secondary full-width" id="assetImportBtn" title="Import several approved images at once. Click an asset to place it in the current scene.">＋ Import assets</button>`);
document.querySelector('.sidebar-bottom').before(lib);
const assetIn=el('input',{type:'file',accept:'image/*',multiple:true,hidden:true});document.body.append(assetIn);
$('assetImportBtn').onclick=()=>assetIn.click();
assetIn.onchange=async e=>{for(const f of e.target.files){await new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{M.registerAsset(f.name.replace(/\.[^.]+$/,''),r.result,im.width/im.height);res()};im.onerror=res;im.src=r.result};r.readAsDataURL(f)})}e.target.value='';M.notify('Assets imported')};
function renderAssets(){const A=M.project.assets||[];$('assetCount').textContent=String(A.length).padStart(2,'0');
 $('assetList').innerHTML=A.length?'':'<p class="helper-copy">No assets yet. Import the approved images for this production.</p>';
 A.forEach(a=>{const b=el('div',{className:'asset-item',title:'Place in current scene'},`<img src="${a.src}" alt=""><span>${esc(a.name)}</span><button title="Remove from library (scenes keep their copy)">×</button>`);
  b.onclick=ev=>{if(ev.target.tagName==='BUTTON'){M.project.assets=A.filter(x=>x!==a);M.save();return renderAssets()}M.addElement('image',{name:a.name,src:a.src,aspect:a.aspect,sx:5,sy:5,sz:1})};$('assetList').append(b)})}
window.addEventListener('m4m-assets',renderAssets);

/* Guide / SOP */
const steps=[['Creative direction','Approve the premise, narrative, visual language and scene sequence. Write each scene intention first.'],['Asset preparation','Import approved images, textures and audio into the asset library. Nothing unapproved goes in.'],['Environment construction','Set composition, depth (Z), objects and camera position for each scene.'],['Atmosphere and motion','Configure lighting, fog, particles, motion presets and scene sound.'],['Experience assembly','Order the scenes, set lengths and transitions, then run the full preview.'],['Quality assurance','Check continuity, pacing, responsiveness and performance on the target phone.'],['Packaging and archiving','Export the .m4m.json project and archive it with the source assets.']];
const guide=el('div',{className:'guide hidden'},`<div class="guide-card"><span class="eyebrow">M4M STANDARD PRODUCTION WORKFLOW</span><h2>Production guide</h2><ol>${steps.map(([t,d])=>`<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol><p class="helper-copy">Every feature serves a production requirement. Hover any control for an explanation. Export your project at the end of each session.</p><button class="button primary" id="guideClose">Start building</button></div>`);
document.body.append(guide);
const toggleGuide=v=>guide.classList.toggle('hidden',!v);
$('guideBtn').onclick=()=>toggleGuide(true);$('guideClose').onclick=()=>{toggleGuide(false);try{localStorage.setItem('m4m-guide-v02','1')}catch{}};
try{if(!localStorage.getItem('m4m-guide-v02'))toggleGuide(true)}catch{}

new MutationObserver(sync).observe($('currentSceneCrumb'),{childList:true,characterData:true,subtree:true});
sync();
