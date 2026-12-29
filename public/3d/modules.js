/* Two further explorable sculptures for Magnus and voice control. */
(() => {
  'use strict';
  const T=window.JarvisThree, G=window.JarvisGeometry;
  if(!T || !G)return;
  const {Parts, c, TAU, each, glow, plasma}=G;
  const {sin,cos,PI}=Math;
  function magnus(){
    const root=new T.Group(), assembly=new T.Group();
    root.name='Magnus'; root.add(assembly); assembly.rotation.x=-PI/2;
    const disk=new Parts(), foot=new Parts(), shaft=new Parts(), crown=new Parts(), cross=new Parts();
    disk.ring(.001,1.548,-1.67,-1.46,c.dark,.061)
        .ring(1.47,1.55,-1.57,-1.531,c.ice,.006)
        .ring(.03,1.46,-1.474,-1.421,c.gun,.021)
        .ring(1.285,1.32,-1.431,-1.396,c.cyan,.006)
        .ring(.01,1.24,-1.441,-1.378,c.abyss,.024);
    // A tessellated board beneath the piece.
    for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
      const x=(i+.5)*.27, y=(j+.5)*.27;
      if(x*x+y*y>1.24)continue;
      disk.box(x,y,-1.36,.262,.262,.042,((i+j)&1)?c.gun:c.dark);
    }
    each(36,(a,i,s)=>{
      disk.ring(1.385,1.422,-1.42,-1.408,i%3?c.steel:c.ice,0,a,s*.7,0,3);
      if(i%3===0)disk.bolt(1.473,a,-1.458,.022);
    });
    foot.ring(.002,.685,-1.331,-1.232,c.dark,.026)
        .ring(.005,.704,-1.272,-1.221,c.cyan,.009)
        .profile([[.01,-1.227],[.684,-1.227],[.758,-1.176],[.766,-1.115],[.736,-1.065],[.635,-.994],[.556,-.955],[.01,-.94]],c.silver)
        .ring(.1,.769,-1.142,-1.118,c.dark,.005)
        .ring(.005,.631,-.991,-.923,c.gun,.018)
        .ring(.004,.619,-.937,-.908,c.cyan,.004)
        .ring(.005,.66,-.907,-.809,c.silver,.034)
        .ring(.005,.555,-.83,-.777,c.carbon,.01);
    shaft.profile([[.001,-.801],[.522,-.801],[.554,-.759],[.55,-.72],[.5,-.66],[.466,-.632],[.431,-.59],
        [.393,-.52],[.353,-.423],[.312,-.291],[.287,-.173],[.263,.004],[.259,.151],[.27,.293],
        [.305,.397],[.365,.466],[.412,.517],[.405,.576],[.01,.604]],c.silver)
        .ring(.005,.514,.49,.591,c.gun,.033)
        .ring(.004,.526,.566,.606,c.cyan,.011)
        .ring(.01,.555,.599,.682,c.silver,.021)
        .ring(.01,.431,.676,.737,c.carbon,.014);
    each(12,(a,i,s)=>shaft.ring(.464,.556,.618,.659,c.dark,.004,a,s*.56,0,5));
    crown.profile([[.004,.711],[.365,.711],[.363,.775],[.403,.825],[.459,.902],[.505,.958],
        [.54,1.031],[.549,1.104],[.516,1.171],[.416,1.2],[.001,1.198]],c.silver)
        .ring(.002,.542,1.042,1.085,c.dark,.014)
        .ring(.002,.56,1.064,1.1,c.cyan,.003)
        .ring(.002,.578,1.112,1.209,c.steel,.026)
        .ring(.002,.42,1.192,1.26,c.gun,.021)
        .ring(.001,.266,1.248,1.297,c.ice,.011);
    each(12,(a,i,s)=>crown.ring(.479,.577,1.161,1.213,c.carbon,.009,a,s*.482,0,5));
    cross.box(0,0,1.593,.18,.17,.638,c.white,0,.025);
    for(const side of [-1,1]){
      cross.box(side*.189,0,1.679,.235,.169,.188,c.silver,0,.019);
      cross.box(0,side*.084,1.623,.042,.017,.47,c.cyan);
      cross.box(0,side*.085,1.678,.459,.018,.042,c.cyan);
    }
    const parts=[disk,foot,shaft,crown,cross].map((p,i)=>p.mesh(['Board','Pedestal','Body','Crown','Finial'][i]));
    const bg=new Parts();
    each(4,(a,i,s)=> {
      bg.ring(1.475,1.548,-.05,.052,c.nickel,.011,a,s*.82,.09,31)
        .ring(1.497,1.522,.045,.064,c.cyan,.004,a,s*.77,.09,29)
        .ring(1.4,1.411,-.04,.003,c.cyan,0,a,s*.94,0,34);
    });
    each(100,(a,i,s)=>bg.ring(1.588,i%5?1.625:1.687,-.012,.015,i%5?c.steel:c.ice,0,a,s*.28,0,1));
    const halo=bg.mesh('Orbit'); halo.position.set(0,.18,-.91);
    glow(halo,0,0,.04,4.5,4.5,.36,0x06baff);
    glow(parts[0],0,-.19,-1.305,3.5,.55,.58);
    glow(parts[2],0,-.555,.59,1.74,.39,.43);
    glow(parts[4],0,-.094,1.69,1.8,.35,.47);
    root.add(halo); assembly.add(...parts);
    return {root,pose:[.19,-.265,-.065],scale:1.083,
      update(t,open){
        halo.rotation.z=t*.185;
        halo.rotation.y=sin(.72*t)*.06-open*.48;
        halo.position.z=-.94-open*.4;
        parts[0].rotation.z=t*.13+.3*open;
        parts.forEach((p,i)=>{
          p.position.z=([-.725,-.337,.094,.514,.916][i])*open+Math.sin(t*1.46)*(i?.042:0);
          p.position.x=([-.42,-.25,0,.27,.52][i])*open;
        });
        assembly.rotation.z=sin(t*.65)*.216;
      }
    };
  }

  function signal(){
    const root=new T.Group();
    const gimbals=[];
    for (let k=0;k<3;k++){
      const r=1.988-.273*k,p=new Parts();
      p.ring(r-.083,r,-.067,.064,k===1?c.steel:c.gun,.019)
       .ring(r-.057,r-.03,.063,.068,c.cyan,.001)
       .ring(r-.052,r-.027,-.075,-.065,c.diode,.002);
      each(6,(a,i,s)=>{
        p.ring(r-.143,r+.039,-.094,.102,c.carbon,.019,a,s*.31,.23,12)
         .ring(r-.086,r+.013,.102,.114,c.silver,.004,a,s*.22,.23,8)
         .ring(r-.063,r-.01,.112,.124,c.ice,.003,a,s*.154,.23,5)
         .ring(r-.122,r-.106,-.018,.029,c.ice,.002,a+s*.5,s*.56,.23,13);
        p.bolt(r-.058,a+.142,.105,.023);
        p.bolt(r-.058,a-.142,.105,.023);
      });
      each(120,(a,i,s)=>p.ring(r-.02,r+.013,-.038,.032,i%10===0?c.cyan:c.nickel,.005,a,s*.31,0,1));
      const m=p.mesh('Gimbal '+k);
      each(3,a=>glow(m,(r-.033)*cos(a),(r-.033)*sin(a),.131,.91,.93,.58));
      root.add(m);gimbals.push(m);
    }
    const nucleus=plasma(.426);
    root.add(nucleus);
    const mist=glow(root,0,0,.44,2.96,2.96,.58);
    const geo=new T.BufferGeometry();
    const density=112, rows=48, arr=new Float32Array(density*rows*3);
    const coord=new T.Float32BufferAttribute(arr,3);
    const col=new Float32Array(arr.length);
    for(let i=0;i<density*rows;i++){
      const y=i%density;
      col[i*3]=.12+.29*cos(y*.21);
      col[i*3+1]=.68+.34*cos(y*.22);
      col[i*3+2]=1;
    }
    geo.setAttribute('position',coord);
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const cloud=new T.Points(geo,new T.PointsMaterial({size:.019,transparent:true,opacity:.89,
       vertexColors:true,blending:T.AdditiveBlending,depthWrite:false}));
    cloud.frustumCulled=false;root.add(cloud);
    return {root,pose:[.115,-.145,.035],scale:1,
      update(t,open){
        gimbals.forEach((m,i)=>{
          m.rotation.x=[.22,.63,1.02][i]+.365*sin(t*(.54+i*.14)+i*1.71)-open*.58;
          m.rotation.y=[.42,-.97,.64][i]+.44*sin(t*(.45+i*.09)+i*1.23)-open*.27;
          m.rotation.z=(i%2===1?-.42:.26)*t+.87*i;
          m.position.z=(-1.19+1.26*i)*open;
        });
        let q=0;
        for(let i=0;i<rows;i++){
          const a=TAU*i/rows;
          for(let j=0;j<density;j++){
            const x=j/(density-1)*2-1;
            const w=1.-x*x;
            const amp=.125+.72*(.55+.28*sin(12*x-3*t)+.17*sin(34*x+3.2*t+.89*sin(a*4+t)))+.09*cos(64*x+2.35*t);
            const d=w*(amp+.18*sin(a*3.+x*4+t));
            coord.array[q++]=x*1.31;
            coord.array[q++]=d*sin(a)+.16*w*sin(x*7.+t*2);
            coord.array[q++]=d*cos(a);
          }
        }
        coord.needsUpdate=true;
        cloud.rotation.z=.086*sin(t*1.3);
        nucleus.rotation.y=t*.5;
        mist.material.opacity=.61+.1*cos(t*3.5);
      }
    };
  }
  Object.assign(G,{magnus,signal});
})();
