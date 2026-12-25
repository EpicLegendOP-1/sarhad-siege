/* Sarhad Siege · looks only. Sky, light, and the glows on enemies.
   Nothing here touches gameplay: the extra enemy parts are never added to e.hits, so hitboxes, damage and AI stay exactly the same. */

/* ---------- renderer + light ---------- */
/* no tone mapping: it washed out the map colours */
const fill=new THREE.DirectionalLight(0x9fb8ff,.28);fill.position.set(-30,18,-25);scene.add(fill); // cool rim/fill from the far side

/* gradient sky dome + sun glow, tinted per map */
const SKY_MAT=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{top:{value:new THREE.Color()},mid:{value:new THREE.Color()},bot:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(30,45,20).normalize()},sunCol:{value:new THREE.Color()}},
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform vec3 top,mid,bot,sunCol,sunDir;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.0?mix(mid,top,pow(clamp(h*1.6,0.0,1.0),0.7)):mix(mid,bot,clamp(-h*4.0,0.0,1.0));'+
  'float s=max(dot(vP,sunDir),0.0);c+=sunCol*(pow(s,350.0)*1.4+pow(s,18.0)*0.28);gl_FragColor=vec4(c,1.0);}'});
const SKY=new THREE.Mesh(new THREE.SphereGeometry(330,32,16),SKY_MAT);SKY.renderOrder=1;SKY.frustumCulled=false;scene.add(SKY);

const _buildMap=buildMap;
buildMap=function(m){
 _buildMap(m);
 const sky=new THREE.Color(m.sky),fog=new THREE.Color(m.fog[0]);
 SKY_MAT.uniforms.mid.value.copy(fog);
 SKY_MAT.uniforms.top.value.copy(sky).lerp(new THREE.Color(0x3f6fb0),.55).multiplyScalar(.9);
 SKY_MAT.uniforms.bot.value.copy(fog).multiplyScalar(.75);
 SKY_MAT.uniforms.sunCol.value.setHex(m.sun[0]);
 SKY_MAT.uniforms.sunDir.value.copy(sun.position).normalize();
 scene.background=null;
 fill.intensity=m.id==='taftan'?.18:.28;
};
/* keep the sky centred on the camera so it never clips */
const _upd=updateFX;updateFX=function(dt){_upd(dt);SKY.position.copy(rig.position)};

/* lights and shields. The models themselves are in enemymodels.js */
/* shield: a soft shell that is clear in the middle and bright at the rim */
const SHELL_GEO=new THREE.SphereGeometry(1,36,24),SHELL_MAT=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:.3}},
 vertexShader:'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying vec3 vN,vV;uniform float k;void main(){float r=1.0-abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(vec3(.3,.78,1.0)*(r*r*r*1.5+.05)*k,1.0);}'});
const _makeEnemy=makeEnemy;
makeEnemy=function(type,x,z){
 const e=_makeEnemy(type,x,z);
 if(e.body&&type!=='rival'){const glow=glowSprite(e.T.visor,.42);glow.position.set(0,1.8,.24);e.body.add(glow);e.visorGlow=glow}
 if(type==='titan'){const core=glowSprite(0xff3a2a,.7);core.position.set(0,1.34,.3);e.body.add(core);e.coreGlow=core}
 if(e.shMax){const b=new THREE.Mesh(SHELL_GEO,SHELL_MAT.clone()),r=e.height*.62;b.scale.set(r*.85,r,r*.85);b.position.y=e.height*.5;b.renderOrder=3;e.g.add(b);e.bubble=b}
 return e};

/* glow pulse and shield, purely visual */
const _updEn=updateEnemies;
updateEnemies=function(dt){_updEn(dt);
 for(const e of ENEMIES){
  if(e.bubble){const on=e.shield>0;e.bubble.visible=on;if(on)e.bubble.material.uniforms.k.value=(e.shHit>0?1.3:.55+.12*Math.sin(e.t*3))*(.4+.6*e.shield/e.shMax)}
  const p=.5+Math.sin(e.t*6)*.12;if(e.visorGlow)e.visorGlow.material.opacity=p;if(e.coreGlow)e.coreGlow.scale.setScalar(.6+Math.sin(e.t*4)*.12)}};

/* a short flash when an enemy goes down */
const _kill=killEnemy;
killEnemy=function(e,head){const p=e.g.position.clone();p.y+=e.height*.5;_kill(e,head);
 const s=glowSprite(e.type==='drone'?0x50e0ff:(e.T.visor||0xffa040),e.boss?6:2.2);s.position.copy(p);scene.add(s);
 FX.push({o:s,t:.25,v:new V3(),kill(){scene.remove(s);s.material.dispose()}});
 if(e.bubble)e.bubble.material.dispose()};
