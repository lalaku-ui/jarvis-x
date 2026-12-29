/* Jarvis — procedural engineering models. All dimensions in local scene units. */
(() => {
  'use strict';
  const T = window.JarvisThree;
  if (!T) return;
  const TAU = Math.PI * 2, {sin, cos, max, min, sqrt} = Math;
  const sharedTime = {value:0};
  const c = {
    abyss:[.036,.049,.067,.28], rubber:[.084,.106,.132,.16], dark:[.113,.15,.185,.61],
    carbon:[.162,.203,.25,.56], gun:[.245,.299,.36,.77], nickel:[.353,.410,.474,.8],
    steel:[.47,.55,.63,.75], silver:[.615,.686,.75,.9], white:[.81,.853,.89,.64],
    copper:[.42,.185,.097,.69], gold:[.67,.371,.18,.83], bronze:[.355,.167,.098,.79],
    blue:[.009,.36,.68,-1], ice:[.625,.98,1,-1], cyan:[.015,.86,1,-1],
    diode:[.04,.675,.98,-1], hot:[.9,1,1,-1], orange:[1,.46,.087,-1]
  };
  const vertex = `
    attribute vec4 finish;
    varying vec3 vn, vp, vl;
    varying vec4 vm;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      vn=normalMatrix*normal;
      vp=p.xyz;
      vl=position;
      vm=finish;
      gl_Position=projectionMatrix*p;
    }`;
  const metal = new T.ShaderMaterial({
    vertexShader:vertex, side:T.DoubleSide, uniforms:{t:sharedTime},
    fragmentShader:`
    uniform float t;
    varying vec3 vn, vp, vl;
    varying vec4 vm;
    float sat(float v){return clamp(v,0.,1.);}
    float band(float x, float a, float b, float e){return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}
    float rand(vec3 p){
      p=fract(p*vec3(.1031,.11369,.13787));
      p+=dot(p,p.yxz+19.19);
      return fract((p.x+p.y)*p.z);
    }
    void main(){
      vec3 n=normalize(vn);
      vec3 eye=normalize(-vp);
      if(dot(n,eye)<0.) n=-n;
      vec3 r=reflect(-eye,n);
      float fres=pow(1.-sat(dot(n,eye)),3.);
      float a=atan(vl.y,vl.x);
      float radius=length(vl.xy);
      if(vm.a < 0.){
        float k=.95+.05*sin(t*2.6+2.*a);
        float w=.76+.22*max(n.z,0.);
        vec3 emissive=vm.rgb*vec3(k*w,k*w,1.)*(1.+.13*cos(2.*a+t));
        emissive+=vec3(.055,.115,.14)*fres;
        gl_FragColor=vec4(emissive,1.);
        return;
      }
      vec3 key=vec3(-.52,.78,.355);
      float up=sat(dot(key,n));
      float soft=sat(dot(n,vec3(.86,.23,.47)));
      float spec=vm.a;
      vec3 albedo=vm.rgb;
      // The reflection field is evaluated in the camera's studio space.
      float y=r.y-.26*r.x;
      float x=r.x+.37*r.y;
      float rim=band(y,.55,.83,.10);
      float roll=band(y,-.82,-.5,.16);
      float line=band(x,-.92,-.68,.04)*band(r.y,-.6,.87,.11);
      float high=band(y,.05,.29,.065)*band(x,-.42,.52,.12);
      float panel=band(x,.36,.51,.065)*band(y,-.4,.5,.09);
      vec3 env = vec3(.034,.058,.086)+vec3(.15,.21,.29)*r.y*r.y;
      env+=vec3(1.,1.,1.)*(rim+.71*line+.64*panel+.17*high);
      env+=vec3(.46,.74,1.)*roll*.55;
      env+=vec3(.065,.72,1.)*band(x,.83,.92,.032)*1.1;
      env+=vec3(.16,.64,1.)*band(y,-.96,-.9,.035)*.5;
      env+=vec3(.92,.94,1.)*pow(sat(dot(r,normalize(vec3(-.85,.62,.55)))),23.)*2.;
      env+=vec3(.94,.97,1.)*pow(sat(dot(r,normalize(vec3(.34,.6,.86)))),45.)*1.1;
      vec3 col = albedo*(.205+.74*up+.23*soft);
      float ca=cos(2.*a+1.58);
      float brush=pow(sat(ca),5.)+.4*pow(sat(ca+.125),18.);
      float lathe=.77+.23*cos(4.*a-.6);
      col *= mix(1.,lathe+.28*brush,sat(n.z)*spec);
      float falloff=.72+.28*cos(2.*a+1.5);
      col += (albedo*.86+.067)*env*spec*mix(1.,falloff,.66*abs(n.z));
      col += fres*vec3(.12,.204,.295)*spec;
      col *= .69 + .24*smoothstep(-1.27,.87,vp.y)+.12*sat(-vp.x);
      col += vec3(.06,.28,.43)*pow(sat(dot(n,normalize(vec3(.59,.71,-.19)))),8.);
      col += vec3(.34,.6,.84)*pow(sat(dot(n,normalize(vec3(-.65,.8,.22)))),17.);
      // Reflections of the ion channels on the facing bevels.
      float facing=dot(normalize(vl.xy+vec2(.00001)),n.xy);
      float edge1=exp(-abs(radius-1.485)*7.8);
      float edge2=exp(-abs(radius-.705)*9.);
      float light=edge1*(.21+sat(facing*sign(1.485-radius)))+edge2*(.18+sat(-facing));
      col+=vec3(.025,.41,.63)*light*(.46+.64*spec);
      float grain=rand(floor(vl*vec3(510.,510.,321.)));
      col*=.953+.094*grain;
      gl_FragColor=vec4(col,1.);
    }`
  });
  // Batch thousands of profiled parts by moving assembly, rather than a draw per bolt.
  class Parts {
    constructor(){this.pos=[];this.norm=[];this.fin=[];this.idx=[];}
    v(p,n,color) {
      this.pos.push(...p);this.norm.push(...n);this.fin.push(...color);
    }
    quad(a,b,d,e,n,color) {
      const k=this.pos.length/3;
      this.v(a,n,color);this.v(b,n,color);this.v(d,n,color);this.v(e,n,color);
      this.idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    profile(rz, color, start=0, arc=TAU, steps=0, center=[0,0,0], tilt=0, caps=true){
      const [cx,cy,cz]=center, count=steps||max(2,Math.ceil(arc*20));
      const pt=(k,a)=>[cx+rz[k][0]*cos(a+tilt*rz[k][0]),cy+rz[k][0]*sin(a+tilt*rz[k][0]),cz+rz[k][1]];
      for(let k=0;k<rz.length;k++){
        const l=(k+1)%rz.length, dr=rz[l][0]-rz[k][0], dz=rz[l][1]-rz[k][1];
        const len=Math.hypot(dr,dz);
        if(!len)continue;
        const nr=dz/len,nz=-dr/len;
        for(let j=0; j<=count; j++){
          const a=start+arc*j/count;
          const ni=a+tilt*rz[k][0],nj=a+tilt*rz[l][0];
          const base=this.pos.length/3;
          this.v(pt(k,a),[nr*cos(ni),nr*sin(ni),nz],color);
          this.v(pt(l,a),[nr*cos(nj),nr*sin(nj),nz],color);
          if(j>0)this.idx.push(base-2,base,base-1,base-1,base,base+1);
        }
      }
      if(arc<TAU-.0001 && caps){
        for(const f of [0,1]){
          const end=start+arc*f, angle=end+tilt*(rz[0][0]+rz[2][0]);
          const normal=f?[ -sin(angle),cos(angle),0 ]:[sin(angle),-cos(angle),0];
          const base=this.pos.length/3;
          for(let k=0;k<rz.length;k++)this.v(pt(k,end),normal,color);
          for(let i=1;i<rz.length-1;i++)this.idx.push(base,base+i,base+i+1);
        }
      }
      return this;
    }
    ring(inner,outer,back,front,col,bevel=0,centerAngle=Math.PI,arc=TAU,tilt=0,steps=0,offset=[0,0,0]){
      const b=min(bevel,(outer-inner)*.48,(front-back)*.47);
      const cross = b>0 ?
        [[inner+b,back],[outer-b,back],[outer,back+b],[outer,front-b],
         [outer-b,front],[inner+b,front],[inner,front-b],[inner,back+b]]
        : [[inner,back],[outer,back],[outer,front],[inner,front]];
      return this.profile(cross,col,centerAngle-arc*.5-tilt*(inner+outer)*.5,arc,steps,offset,tilt);
    }
    bolt(radius,a,z,size=.038){
      const off=[radius*cos(a),radius*sin(a),z];
      this.ring(.0001,size*1.3,-.004,.006,c.abyss,0,Math.PI,TAU,0,12,off);
      this.ring(size*.52,size,.002,.017,c.steel,.004,Math.PI,TAU,0,12,off);
      this.ring(.0001,size*.56,.011,.0176,c.rubber,0,Math.PI,TAU,0,6,off);
    }
    box(x,y,z,w,h,d,color,angle=0,round=0){
      const g=round?new T.RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d);
      g.rotateZ(angle);g.translate(x,y,z);
      this.geometry(g,color);
      g.dispose();
    }
    geometry(geo,color){
      const k=this.pos.length/3;
      const p=geo.getAttribute('position'),n=geo.getAttribute('normal');
      for(let i=0;i<p.count;i++){
        this.v([p.getX(i),p.getY(i),p.getZ(i)],[n.getX(i),n.getY(i),n.getZ(i)],color);
        if(!geo.index)this.idx.push(k+i);
      }
      if(geo.index)for(const i of geo.index.array)this.idx.push(k+i);
    }
    mesh(name){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3));
      geo.setAttribute('finish',new T.Float32BufferAttribute(this.fin,4));
      geo.setIndex(this.idx);geo.computeBoundingSphere();
      const result=new T.Mesh(geo,metal);
      result.name=name;
      return result;
    }
  }
  function each(n,fn,phase=0){for(let i=0;i<n;i++)fn(i*TAU/n+phase,i,TAU/n);}
  let glowTexture;
  function glow(parent,x,y,z,w,h,opacity,color=0x14caff){
    if(!glowTexture){
      const can=document.createElement('canvas');can.width=can.height=128;
      const ctx=can.getContext('2d');
      const grad=ctx.createRadialGradient(64,64,0,64,64,64);
      [[0,1],[.12,.79],[.29,.44],[.5,.175],[.74,.045],[1,0]].forEach(
        ([s,a])=>grad.addColorStop(s,'rgba(255,255,255,'+a+')')
      );
      ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
      glowTexture=new T.CanvasTexture(can);
    }
    const sprite=new T.Sprite(new T.SpriteMaterial({
      map:glowTexture,color,transparent:true,blending:T.AdditiveBlending,
      depthTest:true,depthWrite:false,opacity
    }));
    sprite.scale.set(w,h,1);sprite.position.set(x,y,z);parent.add(sprite);
    return sprite;
  }
  function plasma(r){
    return new T.Mesh(new T.SphereGeometry(r,64,40),new T.ShaderMaterial({
      uniforms:{t:sharedTime},
      vertexShader:`varying vec3 v,n,p;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          p=normalize(position);n=normalMatrix*normal;v=-mv.xyz;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform float t;
        varying vec3 v,n,p;
        float hash(vec3 q){
          q=fract(q*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
        }
        float noise(vec3 q){
          vec3 i=floor(q), f=fract(q);f=f*f*(3.-2.*f);
          return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
        }
        void main(){
          vec3 q=normalize(p), eye=normalize(v), N=normalize(n);
          float f=clamp(dot(eye,N),0.,1.);
          float a=atan(N.y,N.x);
          float r=sqrt(1.-f*f);
          float time=t*.32;
          float g=noise(4.*q+time);
          float h=noise(q*10.+g*3.-time*.6);
          float l=noise(q*24.+h*2.+time);
          float tangle=abs(sin(8.*g+3.*h+1.7*l+time));
          float electricity=pow(1.-tangle,5.);
          float strands=pow(abs(sin(72.*a+5.*h+r*7.)),22.)*h;
          float core=pow(f,11.)+pow(f,32.)*.65;
          vec3 color=vec3(.007,.057,.17)+vec3(.02,.395,.69)*(g+.42*h)+vec3(.08,.77,1.)*(electricity*.58+strands*.28);
          color+=vec3(.0,.61,.87)*pow(1.-f,1.2);
          color+=vec3(.09,.68,1.)*exp(-abs(r-.922)*65.);
          color+=vec3(.64,1.,1.)*core;
          color+=vec3(.86,1.,1.)*pow(max(0.,dot(N,normalize(vec3(-.43,.57,.82)))),60.)*.64;
          color+=vec3(.34,.8,1.)*pow(max(0.,dot(N,normalize(vec3(.55,-.66,.53)))),25.)*.4;
          gl_FragColor=vec4(color,1.);
        }`
    }));
  }
  function core(){
    const root=new T.Group();root.name="Yadro";
    const rear=new Parts(),outer=new Parts(),power=new Parts(),bezel=new Parts(),inner=new Parts(),rotor=new Parts();
    // Heat sink, faceted rear cover and lit conduits also visible from behind.
    rear.ring(.56,1.87,-.38,.055,c.dark,.055)
        .ring(.05,1.59,-.59,-.23,c.gun,.085)
        .ring(.02,.97,-.69,-.56,c.dark,.055)
        .ring(.05,.67,-.74,-.6,c.gun,.033)
        .ring(.16,.39,-.751,-.71,c.rubber,.012)
        .ring(.01,.17,-.758,-.72,c.ice,.01)
        .ring(.6,.626,-.755,-.731,c.diode,.007)
        .ring(.84,.867,-.705,-.655,c.cyan,.008)
        .ring(1.34,1.392,-.6,-.577,c.cyan,.005)
        .ring(1.65,1.77,-.4,-.348,c.gun,.02);
    each(28,(a,i,s)=>{
      rear.ring(1.02,1.27,-.64,-.573,c.carbon,.014,a,s*.81,.25,4);
      rear.ring(1.42,1.54,-.617,-.565,c.nickel,.008,a,s*.6,-.08,3);
    });
    each(4,(a,i)=>rear.ring(1.51-i*.11,1.79-i*.046,-.55+i*.036,-.527+i*.036,c.carbon,.006));
    outer.ring(1.68,1.93,-.305,.275,c.abyss,.02)
         .ring(1.79,1.987,-.25,-.14,c.gun,.027)
         .ring(1.89,1.965,-.141,-.102,c.diode,.007)
         .ring(1.89,2.004,-.105,-.017,c.dark,.012)
         .ring(1.82,1.96,.024,.075,c.carbon,.012)
         .ring(1.87,1.966,.08,.105,c.cyan,.002)
         .ring(1.78,2.01,.13,.265,c.steel,.023)
         .ring(1.751,1.82,.226,.37,c.dark,.017)
         .ring(1.73,1.762,.26,.38,c.silver,.009)
         .ring(1.755,1.782,.334,.373,c.cyan,.004);
    each(12,(a,i,s)=>{
      outer.ring(1.803,2.012,.207,.357,c.gun,.024,a,s*.971,-.28,13)
           .ring(1.83,1.961,.355,.376,c.carbon,.008,a,s*.847,-.28,11)
           .ring(1.872,1.925,.373,.38,c.abyss,.002,a,s*.59,-.22,9)
           .ring(1.881,1.915,.38,.384,i%3===1?c.diode:c.cyan,.001,a,s*.46,-.22,7)
           .ring(1.916,2,-.06,.135,c.carbon,.014,a,s*.21,.12,3);
      outer.bolt(1.9,a+s*.367,.377,.03);
      outer.bolt(1.9,a-s*.369,.377,.03);
    },TAU/24);
    each(120,(a,i,s)=>outer.ring(1.92,2.008,-.36,-.232,c.carbon,.008,a,s*.65,0,1));
    // The phosphor sections are interrupted by individually wound copper conductors.
    power.ring(1.18,1.72,-.08,.136,c.abyss,.023)
         .ring(1.257,1.717,.104,.268,c.blue,.027)
         .ring(1.29,1.681,.156,.317,c.cyan,.032)
         .ring(1.338,1.624,.27,.342,c.ice,.03)
         .ring(1.399,1.565,.326,.352,c.hot,.011);
    each(180,(a,i,s)=>{
      power.ring(1.294,1.692,.339,.354,i%3===0?c.diode:c.cyan,0,a,s*.15,-.069,1);
    });
    each(12,(a,i,s)=>{
      power.ring(1.204,1.784,.11,.396,c.dark,.028,a,s*.447,.08,8)
           .ring(1.222,1.763,.325,.414,c.bronze,.028,a,s*.392,.08,8);
      for(let k=-4;k<=4;k++){
        power.ring(1.237,1.75,.347,.461,k%2?c.copper:c.gold,.036,a+k*.0211,s*.033,.08,2);
      }
      for(const side of [-1,1]){
        power.ring(1.20,1.795,.295,.484,c.gun,.028,a+side*.114,s*.048,.08,2)
             .ring(1.244,1.739,.39,.488,c.nickel,.016,a+side*.115,s*.018,.08,1);
      }
      power.ring(1.266,1.71,.454,.47,c.dark,.007,a,.036,.08,2);
      power.ring(1.44,1.559,.465,.483,c.silver,.005,a,.035,.08,2);
    });
    bezel.ring(.717,1.25,.063,.36,c.carbon,.048)
         .ring(1.179,1.272,.31,.426,c.steel,.018)
         .ring(1.185,1.228,.424,.435,c.dark,.004)
         .ring(1.137,1.18,.34,.41,c.abyss,.009)
         .ring(1.137,1.155,.407,.419,c.ice,.002)
         .ring(.884,1.115,.309,.441,c.gun,.023)
         .ring(.88,.924,.407,.468,c.nickel,.01)
         .ring(.845,.876,.407,.458,c.dark,.007);
    each(84,(a,i,s)=>{
      bezel.ring(1.075,1.139,.411,.449,i%7===0?c.cyan:c.abyss,.003,a,s*.42,.17,2);
    });
    each(6,(a,i,s)=>{
      bezel.ring(.901,1.068,.438,.479,c.steel,.014,a,s*.936,.05,19)
           .ring(.939,1.036,.478,.485,c.carbon,.002,a,s*.673,.05,14)
           .ring(.952,1.017,.485,.489,c.abyss,.001,a,s*.57,.05,12)
           .ring(.963,.988,.486,.49,c.diode,0,a,s*.505,.04,10);
      for(const k of [-1,1]) bezel.bolt(.986,a+k*.408,.481,.037);
    },TAU/12);
    inner.ring(.584,.838,.09,.419,c.rubber,.03)
         .ring(.753,.85,.31,.461,c.carbon,.017)
         .ring(.772,.813,.451,.474,c.cyan,.005)
         .ring(.684,.76,.333,.496,c.nickel,.016)
         .ring(.698,.729,.49,.5,c.abyss,.003)
         .ring(.628,.68,.28,.456,c.gun,.012)
         .ring(.58,.636,.301,.433,c.ice,.015);
    each(36,(a,i,s)=>{
      inner.ring(.636,.684,.436,.467,i%3===0?c.hot:c.dark,.004,a,s*.6,0,2);
    });
    each(3,(a,i,s)=>{
      rotor.ring(.717,.862,.466,.496,c.dark,.008,a,s*.39,.2,16)
           .ring(.75,.844,.494,.512,c.steel,.007,a,s*.36,.2,16)
           .ring(.771,.816,.51,.517,c.abyss,.002,a,s*.315,.2,14);
      for(let j=-2;j<=2;j++)rotor.ring(.779,.805,.516,.518,c.cyan,0,a+j*.099,.06,0,2);
    });
    const bodies=[rear,outer,power,bezel,inner,rotor].map((p,i)=>p.mesh(['Backplate','Shell','Coils','Frame','Gasket','Rotor'][i]));
    const orb=plasma(.622);orb.position.z=.14;
    const light=new T.Group();light.name='Lens';light.add(orb);
    const center=glow(light,0,0,.786,2.88,2.88,.41);
    const streak=glow(light,0,0,.79,6.3,.061,.35,0x58dfff);
    glow(light,0,0,.8,4.2,.23,.16,0x2bdcff);
    const glowLayer=new T.Group();
    each(12,a=>{
      glow(glowLayer,1.48*cos(a),1.48*sin(a),.49,1.7,1.7,.27);
    },TAU/24);
    bodies[2].add(glowLayer);
    const backlight=glow(bodies[0],0,0,-.78,2.1,2.1,.44);
    bodies.push(light);
    root.add(...bodies);
    const offsets=[-1.62,-.9,-.15,.56,1.04,1.46,2.03];
    return {
      root,pose:[.245,-.485,-.13],scale:1,
      update(t,open) {
        bodies.forEach((part,i)=>{part.position.z=offsets[i]*open;});
        bodies[1].rotation.z=-.018*t-open*.55;
        bodies[2].rotation.z=.063*t+.08+open*.45;
        bodies[3].rotation.z=-.093*t-open*.63;
        bodies[5].rotation.z=.34*t+open*1.1;
        orb.rotation.y=.23*t;
        orb.rotation.z=.095*t;
        center.material.opacity=.44+.069*sin(2.55*t+.5);
        backlight.material.opacity=.5+.1*cos(3.7*t);
        streak.material.opacity=.32+.075*sin(2.3*t+.3);
      }
    };
  }
  window.JarvisGeometry={core,Parts,plasma,glow,c,each,metal,TAU,sharedTime};
})();
