import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const cache=new Map(),cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,2,.13),ball=new T.SphereGeometry(1,18,12),wheel=new T.CylinderGeometry(1,1,1,32)
export const dark=0x101324,cyan='#65faff',pink='#ff365e',lime='#daff45'
export function mat(c){if(!cache.has(c))cache.set(c,typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,metalness:.46,roughness:.29}));return cache.get(c)}
export function group(p,x=0,y=0,z=0){let o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
export function box(p,c,x,y,z,w,h,d,geo=cube){let b=new T.Mesh(geo,mat(c));b.position.set(x,y,z);b.scale.set(w,h,d);b.castShadow=b.receiveShadow=typeof c==='number';p.add(b);return b}
export function orb(p,c,x,y,z,r){return box(p,c,x,y,z,r,r,r,ball)}
export function car(p,paint){let b=group(p),c=paint?0x36eabc:0xff5010
const slab=(...args)=>box(b,...args,round)
slab(dark,0,.35,0,2.34,.4,4.9);slab(c,0,.62,0,2.4,.56,4.74);slab(0x142037,0,.97,.14,1.94,.74,2.5);slab(c,0,1.34,.23,1.78,.08,1.54)
for(let i of [-1,1]){slab(c,i*.89,1.13,-.85,.1,.09,1.12).rotation.x=-.46;slab(c,i*.88,1.13,1.21,.21,.1,1.14).rotation.x=.53;slab(c,i*1.08,.84,0,.29,.21,4.27);box(b,cyan,i*1.19,.31,0,.035,.04,4.36);box(b,dark,i*1.21,.59,.5,.06,.32,.76).rotation.x=.2
for(let j of [-1,1]){let w=group(b,i*1.16,.47,j*1.51);for(let [r,l,col] of [[.47,.34,0x080911],[.352,.36,0x62687e],[.314,.37,dark],[.108,.4,c]])box(w,col,0,0,0,r,l,r,wheel).rotation.z=Math.PI/2;for(let k=0;k<6;k++)box(w,0x82889a,i*.193,0,0,.02,.62,.033).rotation.x=k*.524;slab(dark,i*.74,.687,j*2.35,.84,.25,.11);for(let k=0;k<3;k++)box(b,j===1?pink:'#efffff',i*(.52+.2*k),.71,j*2.415,.15,.083,.04).rotation.z=i*.28}
box(b,dark,i*.73,1.08,1.98,.07,.45,.21);box(b,c,i*1.21,1.3,2,.08,.28,.57);box(b,dark,i*.49,.4,2.42,.42,.19,.11);box(b,cyan,i*.49,.4,2.49,.32,.083,.02)}
slab(dark,0,1.31,2,2.49,.11,.41);box(b,pink,0,.73,2.38,1.83,.033,.05);for(let i=-3;i<=3;i++)box(b,dark,i*.1,.45,-2.457,.06,.24,.04);for(let z of [-1.81,1.82])box(b,dark,0,.908,z,.47,.02,1.03);box(b,dark,0,1.39,.22,.47,.02,1.41);return b}
export function rider(p,v,color=cyan){let b=group(p);for(let i of [-1,1]){if(v===2||i===1){let x=v===2?i*.27:0;box(b,dark,x,.12,0,v===2?.21:.82,.16,2.24,round);box(b,color,x,.07,0,v===2?.22:.83,.055,2.2,round)}if(!v)for(let j of [-1,1])orb(b,0xff8611,i*.29,.075,j*.72,.085);box(b,0x202840,.24*i,.52,.13*i,.27,.77,.3,round).rotation.z=-i*.19;box(b,0x292948,i*.56,1.17,0,.25,.77,.26,round).rotation.z=i*.77;orb(b,color,i*.84,.93,0,.139)}box(b,0xe7edf7,0,1.09,0,.77,.85,.47,round).rotation.x=-.19;box(b,dark,0,1.17,.24,.53,.59,.2,round);box(b,color,0,1.2,.35,.31,.1,.02);orb(b,dark,0,1.84,-.16,.42);box(b,color,0,1.85,-.21,.83,.16,.76,round);return b}
