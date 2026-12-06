import { SceneEngine } from './engine.js';

const $=id=>document.getElementById(id);
const uid=()=>`el_${Math.random().toString(36).slice(2,9)}`;
const SCENE_DEFAULTS={intention:'',transition:'fade',audio:null};
const migrate=p=>{if(!p.version){p.scenes.forEach(s=>s.elements.forEach(e=>{if(e.type==='image')e.sx=e.sy=e.sy||5}))}p.version=2;p.assets=p.assets||[];p.scenes.forEach(s=>{for(const k in SCENE_DEFAULTS)s[k]??=SCENE_DEFAULTS[k];s.elements??=[];s.duration??=12});return p};
const defaultProject=()=>({version:2,assets:[],title:'EPHEMERA · First production',scenes:[{id:'scene_1',name:'The Beginning',intention:'',transition:'fade',audio:null,duration:12,background:'#090914',fog:.18,particles:true,elements:[]}]});
let project=defaultProject(),activeSceneId=project.scenes[0].id,selectedId=null,engine=null,previewEngine=null,previewIndex=0,orbitEnabled=false;
const scene=()=>project.scenes.find(s=>s.id===activeSceneId);
const notify=msg=>{const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2400)};
const saveLocal=()=>{try{localStorage.setItem('m4m-production-project',JSON.stringify(project));$('saveState').textContent='Saved locally';}catch(e){$('saveState').textContent='Storage full - export project now';}};
function renderSceneList(){
  $('sceneList').innerHTML='';project.scenes.forEach((s,i)=>{const b=document.createElement('button');b.className='scene-item'+(s.id===activeSceneId?' active':'');b.innerHTML=`<span class="scene-thumb">◈</span><span><b>${escapeHtml(s.name)}</b><small>${s.elements.length} elements · ${s.duration}s</small></span><span class="scene-index">${String(i+1).padStart(2,'0')}</span>`;b.onclick=()=>switchScene(s.id);$('sceneList').appendChild(b);});
  $('sceneCount').textContent=String(project.scenes.length).padStart(2,'0');
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function refreshEngine(){if(engine)engine.dispose();engine=new SceneEngine($('sceneCanvas'),scene());$('viewportEmpty').classList.toggle('hidden',scene().elements.length>0);renderSceneList();renderInspector();updateLabels();saveLocal();}
function updateLabels(){const s=scene(),i=project.scenes.indexOf(s)+1;$('currentSceneCrumb').textContent=`${String(i).padStart(2,'0')} · ${s.name}`;$('viewportSceneName').textContent=`${String(i).padStart(2,'0')} · ${s.name.toUpperCase()}`;$('sceneName').value=s.name;$('backgroundColor').value=s.background;$('fogAmount').value=s.fog;$('particlesToggle').checked=s.particles;$('durationLabel').textContent=`${Number(s.duration).toFixed(1)}s`;$('projectTitle').value=project.title;$('sidebarProjectTitle').textContent=project.title.split('·')[0].trim();}
function switchScene(id){activeSceneId=id;selectedId=null;refreshEngine();}
function renderInspector(){
 const el=scene().elements.find(e=>e.id===selectedId);$('selectionEmpty').classList.toggle('hidden',!!el);$('selectionControls').classList.toggle('hidden',!el);if(!el)return;
 $('elementName').value=el.name;$('selectedTypeIcon').textContent=el.type==='image'?'▧':el.type==='light'?'✧':el.type==='marker'?'T':'◉';
 [['posX',el.x],['posY',el.y],['posZ',el.z],['scaleX',el.sx],['scaleY',el.sy],['scaleZ',el.sz]].forEach(([id,v])=>$(id).value=Number(v??1).toFixed(2));
 $('motionPreset').value=el.motion||'none';$('motionSpeed').value=el.speed||1;$('elementOpacity').value=el.opacity??1;
}
function updateSelected(patch){const el=scene().elements.find(e=>e.id===selectedId);if(!el)return;Object.assign(el,patch);engine.updateElement(el);renderInspector();renderSceneList();saveLocal();}
function addElement(type,extra={}){
 const names={image:'Visual layer',orb:'Luminous object',light:'Atmospheric light',marker:'Scene marker'};
 const el={id:uid(),type:type==='orb'?'orb':type,name:names[type],x:0,y:0,z:0,sx:1,sy:1,sz:1,motion:type==='orb'?'float':'none',speed:1,opacity:1,...extra};
 if(type==='orb')el.geometry=extra.geometry||'orb';
 scene().elements.push(el);selectedId=el.id;engine.addElement(el);$('viewportEmpty').classList.add('hidden');renderInspector();renderSceneList();saveLocal();notify(`${el.name} added`);
}
function addScene(){const n=project.scenes.length+1;const s={id:`scene_${Date.now()}`,name:`New environment ${String(n).padStart(2,'0')}`,duration:12,intention:'',transition:'fade',audio:null,background:'#090914',fog:.18,particles:true,elements:[]};project.scenes.push(s);switchScene(s.id);notify('New scene created');}
function importImage(file){if(!file)return;const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const nm=file.name.replace(/\.[^.]+$/,'');registerAsset(nm,reader.result,img.width/img.height);addElement('image',{name:nm,src:reader.result,aspect:img.width/img.height,sx:5,sy:5,sz:1,motion:'none'});};img.src=reader.result;};reader.readAsDataURL(file);}
function registerAsset(name,src,aspect){project.assets=project.assets||[];if(!project.assets.some(x=>x.src===src))project.assets.push({id:uid(),name,src,aspect});saveLocal();window.dispatchEvent(new Event('m4m-assets'))}
function exportProject(){project.title=$('projectTitle').value;const blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});download(blob,`${slug(project.title)}.m4m.json`);notify('Project exported');}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);}
function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'m4m-project';}
function importProject(file){if(!file)return;const r=new FileReader();r.onload=()=>{try{const p=JSON.parse(r.result);if(!Array.isArray(p.scenes)||!p.scenes.length)throw Error('Invalid project');project=migrate(p);activeSceneId=p.scenes[0].id;selectedId=null;refreshEngine();notify('Project imported');}catch(e){notify('Could not read that project file');}};r.readAsText(file);}
let pTimer=null,pAudio=null;
function stopMedia(){clearTimeout(pTimer);if(pAudio){pAudio.pause();pAudio=null}}
function startPreview(){previewIndex=0;showPreviewScene();}
function showPreviewScene(){
 stopMedia();if(previewEngine)previewEngine.dispose();
 const s=project.scenes[previewIndex],last=previewIndex===project.scenes.length-1,host=$('previewCanvasHost');
 $('previewSceneTitle').textContent=s.name.toUpperCase();
 $('previewProgress').textContent=`${String(previewIndex+1).padStart(2,'0')} / ${String(project.scenes.length).padStart(2,'0')} · ${s.duration}s`;
 $('nextPreviewBtn').innerHTML=last?'Restart ↻':'Skip →';
 const canvas=document.createElement('canvas');host.replaceChildren(canvas);$('previewOverlay').classList.remove('hidden');
 host.style.transition='none';host.style.opacity=s.transition==='cut'?1:0;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{host.style.transition=`opacity ${s.transition==='dissolve'?2.5:1}s`;host.style.opacity=1}));
 previewEngine=new SceneEngine(canvas,s,{interactive:true});
 if(s.audio?.src){pAudio=new Audio(s.audio.src);pAudio.loop=true;pAudio.volume=s.audio.volume??.8;pAudio.play().catch(()=>{})}
 if(!last)pTimer=setTimeout(()=>{previewIndex++;showPreviewScene()},(s.duration||12)*1000);
}
function closePreview(){stopMedia();if(previewEngine)previewEngine.dispose();previewEngine=null;$('previewOverlay').classList.add('hidden');}
$('newSceneBtn').onclick=addScene;$('addSceneBtn').onclick=addScene;
$('addImageBtn').onclick=$('emptyImportBtn').onclick=()=>{$('assetInput').click();};
$('assetInput').onchange=e=>{importImage(e.target.files[0]);e.target.value='';};
$('addOrbBtn').onclick=()=>addElement('orb');$('addLightBtn').onclick=()=>addElement('light');$('addTextBtn').onclick=()=>addElement('marker');
$('sceneName').onchange=e=>{scene().name=e.target.value;renderSceneList();updateLabels();saveLocal();};
$('backgroundColor').oninput=e=>{scene().background=e.target.value;engine.rebuild();saveLocal();};
$('fogAmount').oninput=e=>{scene().fog=Number(e.target.value);engine.rebuild();saveLocal();};
$('particlesToggle').onchange=e=>{scene().particles=e.target.checked;engine.rebuild();saveLocal();};
$('elementName').onchange=e=>updateSelected({name:e.target.value});
[['posX','x'],['posY','y'],['posZ','z'],['scaleX','sx'],['scaleY','sy'],['scaleZ','sz']].forEach(([id,key])=>$(id).onchange=e=>updateSelected({[key]:Number(e.target.value)}));
$('motionPreset').onchange=e=>updateSelected({motion:e.target.value});$('motionSpeed').oninput=e=>updateSelected({speed:Number(e.target.value)});$('elementOpacity').oninput=e=>updateSelected({opacity:Number(e.target.value)});
$('deleteElementBtn').onclick=()=>{scene().elements=scene().elements.filter(e=>e.id!==selectedId);selectedId=null;refreshEngine();notify('Element removed');};
$('projectTitle').onchange=e=>{project.title=e.target.value;$('sidebarProjectTitle').textContent=e.target.value.split('·')[0].trim();saveLocal();};
$('exportProjectBtn').onclick=exportProject;$('importProjectBtn').onclick=()=>$('projectInput').click();$('projectInput').onchange=e=>{importProject(e.target.files[0]);e.target.value='';};
$('previewBtn').onclick=startPreview;$('closePreviewBtn').onclick=closePreview;$('nextPreviewBtn').onclick=()=>{previewIndex=(previewIndex+1)%project.scenes.length;showPreviewScene();};
$('resetViewBtn').onclick=()=>engine.resetView();$('zoomInBtn').onclick=()=>{engine.camera.position.multiplyScalar(.85);};$('zoomOutBtn').onclick=()=>{engine.camera.position.multiplyScalar(1.15);};
$('selectTool').onclick=()=>{orbitEnabled=false;$('selectTool').classList.add('active');$('orbitTool').classList.remove('active');};
$('orbitTool').onclick=()=>{orbitEnabled=true;$('orbitTool').classList.add('active');$('selectTool').classList.remove('active');};
$('sceneCanvas').addEventListener('click',e=>{if(orbitEnabled)return;selectedId=engine.selectAt(e.clientX,e.clientY);renderInspector();});
window.addEventListener('beforeunload',saveLocal);
try{const saved=localStorage.getItem('m4m-production-project');if(saved){const p=JSON.parse(saved);if(p.scenes?.length){project=migrate(p);activeSceneId=p.scenes[0].id;}}}catch{}
refreshEngine();

window.M4M={get project(){return project},get scene(){return scene()},addElement,registerAsset,save:saveLocal,refresh:refreshEngine,switchScene,notify,labels(){renderSceneList();updateLabels();saveLocal()}};
