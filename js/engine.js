import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class SceneEngine {
  constructor(canvas, sceneData, {interactive=false}={}) {
    this.canvas=canvas; this.data=sceneData; this.interactive=interactive; this.clock=new THREE.Clock();
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.15;
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(48,1,.1,500);
    this.camera.position.set(0,0,11);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.enableDamping=true; this.controls.dampingFactor=.06;
    this.objects=new Map(); this.particleSystem=null; this.selected=null;
    this.rebuild();
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(canvas.parentElement||canvas);
    this.resize();
    this.animate();
  }
  clearScene(){
    for(const child of [...this.scene.children]){
      this.scene.remove(child);
      child.traverse?.(o=>{o.geometry?.dispose?.(); if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});
    }
    this.objects.clear(); this.particleSystem=null;
  }
  rebuild(){
    this.clearScene();
    this.scene.background=new THREE.Color(this.data.background||'#090914');
    const fog=Number(this.data.fog??.18);
    this.scene.fog=fog>0?new THREE.FogExp2(this.data.background||'#090914',fog*.035):null;
    this.scene.add(new THREE.AmbientLight(0xffffff,.85));
    const key=new THREE.DirectionalLight(0xc5e5ff,1.4); key.position.set(-4,6,8); this.scene.add(key);
    const fill=new THREE.PointLight(0x8c5bbd,20,35); fill.position.set(4,-1,4); this.scene.add(fill);
    if(this.data.particles!==false) this.addParticles();
    (this.data.elements||[]).forEach(el=>this.addElement(el));
  }
  addParticles(){
    const count=900, positions=new Float32Array(count*3);
    for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*28;positions[i*3+1]=(Math.random()-.5)*16;positions[i*3+2]=(Math.random()-.5)*18;}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const mat=new THREE.PointsMaterial({color:0x9dc9e7,size:.035,transparent:true,opacity:.55,depthWrite:false});
    this.particleSystem=new THREE.Points(geo,mat);this.scene.add(this.particleSystem);
  }
  addElement(el){
    let obj;
    if(el.type==='image'){
      const geometry=new THREE.PlaneGeometry(1,1);
      const material=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:el.opacity??1,side:THREE.DoubleSide,depthWrite:false});
      if(el.src){const texture=((SceneEngine.tex??=new Map()).get(el.src)||(SceneEngine.tex.set(el.src,new THREE.TextureLoader().load(el.src)),SceneEngine.tex.get(el.src)));texture.colorSpace=THREE.SRGBColorSpace;material.map=texture;}
      else material.color.set('#283b50');
      obj=new THREE.Mesh(geometry,material);
      obj.userData.aspect=el.aspect||1.6;
      obj.scale.x=obj.userData.aspect;
    } else if(el.type==='light'){
      obj=new THREE.PointLight(el.color||'#83cfff',el.intensity||35,el.distance||18);
      const marker=new THREE.Mesh(new THREE.SphereGeometry(.12,16,16),new THREE.MeshBasicMaterial({color:el.color||'#83cfff'}));obj.add(marker);
    } else if(el.type==='marker'){
      const group=new THREE.Group();
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.025,8,48),new THREE.MeshBasicMaterial({color:0x69c5ef,transparent:true,opacity:.8}));
      const dot=new THREE.Mesh(new THREE.SphereGeometry(.08,12,12),new THREE.MeshBasicMaterial({color:0xffffff}));group.add(ring,dot);obj=group;
    } else {
      const geometry=el.geometry==='monolith'?new THREE.BoxGeometry(.9,2.7,.65):new THREE.IcosahedronGeometry(.9,2);
      const material=new THREE.MeshStandardMaterial({color:el.color||'#8bb8d1',metalness:.55,roughness:.28,emissive:el.color||'#173448',emissiveIntensity:.35});
      obj=new THREE.Mesh(geometry,material);
    }
    obj.name=el.name||'Element'; obj.position.set(el.x||0,el.y||0,el.z||0);
    obj.scale.set(el.sx??1,el.sy??1,el.sz??1);
    if(el.type==='image'&&el.aspect)obj.scale.x=(el.sx??1)*el.aspect;
    obj.userData.elementId=el.id;obj.userData.motion=el.motion||'none';obj.userData.speed=el.speed||1;obj.userData.baseY=obj.position.y;obj.userData.baseScale=obj.scale.clone();
    this.scene.add(obj);this.objects.set(el.id,obj);return obj;
  }
  updateElement(el){const old=this.objects.get(el.id);if(old){this.scene.remove(old);this.objects.delete(el.id);}return this.addElement(el);}
  selectAt(clientX,clientY){
    const rect=this.canvas.getBoundingClientRect();const pointer=new THREE.Vector2((clientX-rect.left)/rect.width*2-1,-((clientY-rect.top)/rect.height)*2+1);
    const ray=new THREE.Raycaster();ray.setFromCamera(pointer,this.camera);
    const hits=ray.intersectObjects([...this.objects.values()],true);
    if(!hits.length)return null;let obj=hits[0].object;while(obj&&!obj.userData.elementId)obj=obj.parent;return obj?.userData.elementId||null;
  }
  resize(){const parent=this.canvas.parentElement||this.canvas;const w=parent.clientWidth||800,h=parent.clientHeight||500;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  resetView(){this.camera.position.set(0,0,11);this.controls.target.set(0,0,0);this.controls.update();}
  animate=()=>{
    this.raf=requestAnimationFrame(this.animate);const t=this.clock.getElapsedTime();
    for(const obj of this.objects.values()){
      const m=obj.userData.motion,s=obj.userData.speed||1;
      if(m==='float')obj.position.y=obj.userData.baseY+Math.sin(t*s*.8)*.22;
      if(m==='rotate'){obj.rotation.y=t*.35*s;obj.rotation.x=Math.sin(t*.25*s)*.12;}
      if(m==='pulse'){const p=1+Math.sin(t*s*1.5)*.07;obj.scale.copy(obj.userData.baseScale).multiplyScalar(p);}
      if(m==='orbit'){obj.position.x=Math.cos(t*.35*s)*1.2;obj.position.z=Math.sin(t*.35*s)*1.2;}
    }
    if(this.particleSystem)this.particleSystem.rotation.y=t*.008;
    this.controls.update();this.renderer.render(this.scene,this.camera);
  };
  dispose(){cancelAnimationFrame(this.raf);this.resizeObserver?.disconnect();this.renderer.dispose();}
}
