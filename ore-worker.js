/* Questforge local Anvil reader. No network access, no file writes. */
'use strict';
const ORES=[
 ['diamond','diamond_ore','deepslate_diamond_ore'],
 ['iron','iron_ore','deepslate_iron_ore'],
 ['gold','gold_ore','deepslate_gold_ore'],
 ['redstone','redstone_ore','deepslate_redstone_ore'],
 ['lapis','lapis_ore','deepslate_lapis_ore'],
 ['copper','copper_ore','deepslate_copper_ore'],
 ['emerald','emerald_ore','deepslate_emerald_ore'],
 ['coal','coal_ore','deepslate_coal_ore'],
 ['ancient','ancient_debris'],
 ['quartz','nether_quartz_ore'],
 ['nether_gold','nether_gold_ore'],
 ['raw_iron','raw_iron_block'],
 ['raw_copper','raw_copper_block'],
 ['raw_gold','raw_gold_block']
];
const TYPE_BY_NAME=new Map();
ORES.forEach((a,i)=>a.slice(1).forEach(name=>TYPE_BY_NAME.set('minecraft:'+name,i)));
const MAX_NBT=64*1024*1024,MAX_FOUND=2000000;
const decoder=new TextDecoder('utf-8');
class NBTReader {
 constructor(bytes){this.v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);this.b=bytes;this.p=0;this.tags=0}
 check(n){if(!Number.isSafeInteger(n)||n<0||this.p+n>this.b.length)throw Error('NBT tronqué ou invalide')}
 u8(){this.check(1);return this.b[this.p++]}
 i8(){this.check(1);return this.v.getInt8(this.p++)}
 u16(){this.check(2);let n=this.v.getUint16(this.p);this.p+=2;return n}
 i16(){this.check(2);let n=this.v.getInt16(this.p);this.p+=2;return n}
 i32(){this.check(4);let n=this.v.getInt32(this.p);this.p+=4;return n}
 str(){let n=this.u16();this.check(n);let s=decoder.decode(this.b.subarray(this.p,this.p+n));this.p+=n;return s}
 skip(n){this.check(n);this.p+=n}
 len(size=0){let n=this.i32();if(n<0||n>16777216)throw Error('Longueur NBT invalide');if(size)this.check(n*size);return n}
 read(t,d=0){
  if(d>100||++this.tags>3000000)throw Error('NBT trop complexe');
  switch(t){
   case 1:return this.i8();
   case 2:return this.i16();
   case 3:return this.i32();
   case 4:this.check(8);{let x=this.v.getBigInt64(this.p);this.p+=8;return x;}
   case 5:this.check(4);{let x=this.v.getFloat32(this.p);this.p+=4;return x;}
   case 6:this.check(8);{let x=this.v.getFloat64(this.p);this.p+=8;return x;}
   case 7:{let n=this.len(1),x=this.b.subarray(this.p,this.p+n);this.p+=n;return x}
   case 8:return this.str();
   case 9:{let type=this.u8(),n=this.len();if(type===0&&n!==0)throw Error('Liste NBT invalide');if(n>1000000||n>this.b.length-this.p&&type!==0)throw Error('Liste NBT trop longue');let a=new Array(n);for(let i=0;i<n;i++)a[i]=this.read(type,d+1);return a}
   case 10:{let o=Object.create(null);for(;;){let type=this.u8();if(type===0)return o;let name=this.str();o[name]=this.read(type,d+1)}}
   case 11:{let n=this.len(4),a=new Int32Array(n);for(let i=0;i<n;i++)a[i]=this.i32();return a}
   case 12:{let n=this.len(8),a=new Uint32Array(n*2);for(let i=0;i<n*2;i++){a[i]=this.v.getUint32(this.p);this.p+=4}return {longs:a}}
   default:throw Error('Type NBT non pris en charge : '+t);
  }
 }
 root(){if(this.u8()!==10)throw Error('Racine NBT non reconnue');this.str();return this.read(10)}
}
function inflateLZ4Raw(src,outLen){
 const out=new Uint8Array(outLen);let s=0,p=0;
 function extended(n){if(n!==15)return n;for(;;){if(s>=src.length)throw Error('LZ4 tronqué');let a=src[s++];n+=a;if(a!==255)return n}}
 while(s<src.length){
  let token=src[s++],lit=extended(token>>>4);
  if(s+lit>src.length||p+lit>outLen)throw Error('LZ4 littéraux invalides');
  out.set(src.subarray(s,s+lit),p);s+=lit;p+=lit;
  if(s===src.length)break;
  if(s+2>src.length)throw Error('LZ4 offset tronqué');
  let step=src[s]|src[s+1]<<8;s+=2;
  if(step===0||step>p)throw Error('LZ4 offset invalide');
  let n=extended(token&15)+4;if(p+n>outLen)throw Error('LZ4 taille invalide');
  for(let i=0;i<n;i++)out[p+i]=out[p+i-step];p+=n;
 }
 if(p!==outLen)throw Error('LZ4 taille décompressée incorrecte');return out;
}
function inflateLZ4Block(bytes){
 let p=0,total=0,parts=[];const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),magic=[76,90,52,66,108,111,99,107];let ended=false;
 while(p+21<=bytes.length){
  for(let i=0;i<8;i++)if(bytes[p+i]!==magic[i])throw Error('En-tête LZ4Block invalide');
  let method=bytes[p+8]&0xf0,c=v.getUint32(p+9,true),u=v.getUint32(p+13,true);p+=21;
  if(!c&&!u){ended=true;break}if(!c||!u||u>MAX_NBT||total+u>MAX_NBT||p+c>bytes.length)throw Error('Taille LZ4 invalide');
  const src=bytes.subarray(p,p+c);p+=c;
  if(method===16){if(c!==u)throw Error('Bloc LZ4 brut invalide');parts.push(src)}
  else if(method===32)parts.push(inflateLZ4Raw(src,u));
  else throw Error('Méthode LZ4 non reconnue');
  total+=u;
 }
 if(!ended)throw Error('Flux LZ4 incomplet');
 const out=new Uint8Array(total);p=0;for(let part of parts){out.set(part,p);p+=part.length}return out;
}
async function decompress(bytes,type){
 if(type===3){if(bytes.length>MAX_NBT)throw Error('Chunk trop volumineux');return bytes}
 if(type===4)return inflateLZ4Block(bytes);
 if(type!==1&&type!==2)throw Error('Compression non prise en charge : '+type);
 if(typeof DecompressionStream==='undefined')throw Error('Navigateur sans décompression native : utilise Chrome, Edge ou Firefox récent');
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream(type===1?'gzip':'deflate')).getReader();
 const parts=[];let total=0;
 try{for(;;){let {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_NBT){await reader.cancel();throw Error('Chunk décompressé trop volumineux')}parts.push(value)}}finally{reader.releaseLock()}
 const out=new Uint8Array(total);let p=0;for(const part of parts){out.set(part,p);p+=part.length}return out;
}
function bitsAt(words,index,bits,padded){
 let word,shift;if(padded){let per=Math.floor(64/bits);word=Math.floor(index/per);shift=(index%per)*bits}else{let off=index*bits;word=Math.floor(off/64);shift=off%64}
 const hi=words[word*2],lo=words[word*2+1];let value;
 if(shift<32){value=lo>>>shift;if(shift&&shift+bits>32)value|=hi<<(32-shift)}
 else value=hi>>>(shift-32);
 if(shift+bits>64)value|=words[(word+1)*2+1]<<(64-shift);
 return value&((1<<bits)-1);
}
function pickFormat(palLen,data){
 const bits=Math.max(4,Math.ceil(Math.log2(palLen)));
 if(bits>16)throw Error('Palette trop grande');
 if(!data?.longs)throw Error('Palette sans données de blocs');
 let longs=data.longs.length/2,padded=Math.ceil(4096/Math.floor(64/bits)),packed=Math.ceil(4096*bits/64);
 if(longs===padded)return {bits,padded:true,words:data.longs};
 if(longs===packed)return {bits,padded:false,words:data.longs};
 throw Error('Taille de palette invalide ('+longs+' longs)');
}
function withinChunk(cx,cz,o){
 if(!o.radius)return true;let x0=cx*16,z0=cz*16,dx=Math.max(x0-o.x,0,o.x-(x0+15)),dz=Math.max(z0-o.z,0,o.z-(z0+15));return dx*dx+dz*dz<=o.radius*o.radius;
}
// Minecraft 26.3+ uses string block IDs or compounds with "id".
 // Mixed NBT lists wrap non-compound entries in an empty-name tag.
function blockId(entry,depth=0){
 if(depth>4)throw Error('Palette : encapsulation de bloc invalide');
 let id;
 if(typeof entry==='string')id=entry;
 else if(entry&&typeof entry==='object'){
  if(typeof entry.id==='string')id=entry.id;
  else if(typeof entry.Name==='string')id=entry.Name;
  else if(Object.prototype.hasOwnProperty.call(entry,''))return blockId(entry[''],depth+1);
 }
 if(typeof id!=='string'||!id.length)throw Error('Palette : format de bloc non reconnu');
 if(!id.includes(':'))id='minecraft:'+id;
 if(!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id))throw Error('Palette : identifiant de bloc invalide');
 return id;
}
function scanNBT(root,cx,cz,o,collector){
 const chunk=root.Level||root;
 if(Number.isInteger(chunk.xPos)&&chunk.xPos!==cx||Number.isInteger(chunk.zPos)&&chunk.zPos!==cz)throw Error('Coordonnées du chunk différentes de son emplacement');
 const sections=chunk.sections||chunk.Sections;
 if(!Array.isArray(sections))return false;
 let radius2=o.radius*o.radius,baseX=cx*16,baseZ=cz*16;
 for(let sec of sections){
  let sy=sec.Y;
  if(!Number.isInteger(sy)||sy<-128||sy>127)continue;
  let minY=sy*16;
  if(minY+15<o.minY||minY>o.maxY)continue;
  let bs=sec.block_states||sec, palette=bs.palette||bs.Palette;
  if(!palette){
   if(sec.Blocks)throw Error('Ancien format numérique (avant 1.13) non pris en charge');
   if(bs.data||bs.BlockStates)throw Error('Données de blocs sans palette');
   continue;
  }
  if(!Array.isArray(palette)||!palette.length)throw Error('Palette de blocs vide ou invalide');
  collector.sectionsRead=(collector.sectionsRead||0)+1;
  collector.paletteEntries=(collector.paletteEntries||0)+palette.length;
  let lookup=new Int16Array(palette.length);lookup.fill(-1);let found=false;
  for(let i=0;i<palette.length;i++){let kind=TYPE_BY_NAME.get(blockId(palette[i]));if(kind!==undefined&&o.selected.has(kind)){lookup[i]=kind;found=true}}
  if(!found)continue;
  let format=palette.length===1?null:pickFormat(palette.length,bs.data||bs.BlockStates);
  for(let n=0;n<4096;n++){
   const paletteIndex=format?bitsAt(format.words,n,format.bits,format.padded):0;
   if(paletteIndex>=lookup.length)throw Error('Indice de palette hors limite');
   const type=lookup[paletteIndex];if(type<0)continue;
   const x=baseX+(n&15),y=minY+(n>>>8),z=baseZ+((n>>>4)&15);
   if(y<o.minY||y>o.maxY)continue;
   if(o.radius&&((x-o.x)**2+(z-o.z)**2>radius2))continue;
   collector.push(x,y,z,type);
  }
 }
 return true;
}
class Collector{
 constructor(){this.a=[];this.count=0;this.pages=[];this.counts=new Array(ORES.length).fill(0)}
 push(x,y,z,type){if(this.count>=MAX_FOUND){const e=Error('Plus de 2 millions de blocs : réduis le rayon ou le nombre de minerais');e.limit=true;throw e}this.a.push(x,y,z,type);this.count++;this.counts[type]++;if(this.a.length>=65536){this.pages.push(Int32Array.from(this.a));this.a=[]}}
 result(){let out=new Int32Array(this.count*4),p=0;for(let a of this.pages){out.set(a,p);p+=a.length}out.set(this.a,p);return out}
}
function nameRegion(name){let m=/^r\.(-?\d+)\.(-?\d+)\.mca$/i.exec(name);return m?[Number(m[1]),Number(m[2])]:null}
async function scan(files,options,progress=()=>{}){
 let region=[],external=new Map(),seen=new Set(),warnings=[],errors=0,missing=0,scanned=0,eligible=0,processed=0,sectionsRead=0,paletteEntries=0,noterrain=0,ignored=0,duplicates=0,limit=false;
 const warn=(msg)=>{errors++;if(warnings.length<30)warnings.push(msg)};
 const o={...options,selected:new Set(options.selected)};
 for(let f of files){
  let r=nameRegion(f.name);
  if(r){if(r.some(x=>!Number.isSafeInteger(x)||Math.abs(x)>1000000)){warn('Coordonnées de région invalides : '+f.name);continue}if(seen.has(f.name.toLowerCase())){duplicates++;continue}seen.add(f.name.toLowerCase());region.push({file:f,rx:r[0],rz:r[1]})}
  else if(/^c\.-?\d+\.-?\d+\.mcc$/i.test(f.name)){if(external.has(f.name.toLowerCase()))duplicates++;else external.set(f.name.toLowerCase(),f)}
  else ignored++;
 }
 if(duplicates)throw Error('Des fichiers de même nom ont été sélectionnés. Choisis une seule dimension (region) à la fois.');
 if(!region.length)throw Error('Aucun fichier r.X.Z.mca détecté. Sélectionne le dossier region du monde.');
 const collector=new Collector(),bounds=[Infinity,Infinity,-Infinity,-Infinity],chunkBounds=[],chunkSeen=new Set();
 const update=(file,fileIndex,chunk)=>progress({file,fileIndex,totalFiles:region.length,chunk,scanned,sectionsRead,found:collector.count,errors});
 // Read each region once; parse one chunk at a time.
 outer:for(let fileIndex=0;fileIndex<region.length;fileIndex++){
  let {file,rx,rz}=region[fileIndex];update(file.name,fileIndex,0);
  if(o.radius){const x0=rx*512,z0=rz*512,dx=Math.max(x0-o.x,0,o.x-(x0+511)),dz=Math.max(z0-o.z,0,o.z-(z0+511));if(dx*dx+dz*dz>o.radius*o.radius){update(file.name,fileIndex,1024);continue}}
  let regionData;
  try{if(file.size<8192)throw Error('Fichier trop petit');if(file.size>1100*1024*1024)throw Error('Région trop volumineuse');regionData=new Uint8Array(await file.arrayBuffer())}catch(e){warn(file.name+' : '+e.message);continue}
  let v=new DataView(regionData.buffer,regionData.byteOffset,regionData.byteLength);
  for(let i=0;i<1024;i++){
   let cx=rx*32+(i%32),cz=rz*32+(i>>>5);
   if(!withinChunk(cx,cz,o))continue;
   let loc=v.getUint32(i*4),sector=loc>>>8,number=loc&255;
   if(!sector&&!number)continue;
   eligible++;processed++;
   if(processed%12===0)update(file.name,fileIndex,i);
   try{
    if(sector<2||!number)throw Error('Secteur de chunk invalide');
    let p=sector*4096; if(p+5>regionData.length)throw Error('Chunk absent ou tronqué');
    let len=v.getUint32(p),compression=regionData[p+4],isExternal=!!(compression&128),kind=compression&127;
    if(len<1||p+4+len>regionData.length||len+4>number*4096)throw Error('Longueur de chunk invalide');
    let payload;
    if(isExternal){
     let name='c.'+cx+'.'+cz+'.mcc',ext=external.get(name.toLowerCase());
     if(!ext){missing++;throw Error('Fichier externe manquant : '+name)}
     if(ext.size>MAX_NBT)throw Error('Chunk externe trop volumineux');
     payload=new Uint8Array(await ext.arrayBuffer())
    }else payload=regionData.subarray(p+5,p+4+len);
    const raw=await decompress(payload,kind),root=new NBTReader(raw).root();
    // Decode a chunk into a temporary buffer: a damaged section must not contribute partial coordinates.
    const temp={a:[],sectionsRead:0,paletteEntries:0,push(...vals){this.a.push(...vals)}};
    if(scanNBT(root,cx,cz,o,temp)){
     for(let q=0;q<temp.a.length;q+=4)collector.push(temp.a[q],temp.a[q+1],temp.a[q+2],temp.a[q+3]);
     sectionsRead+=temp.sectionsRead;paletteEntries+=temp.paletteEntries;
     scanned++;bounds[0]=Math.min(bounds[0],cx*16);bounds[1]=Math.min(bounds[1],cz*16);bounds[2]=Math.max(bounds[2],cx*16+15);bounds[3]=Math.max(bounds[3],cz*16+15);let key=cx+','+cz;if(!chunkSeen.has(key)){chunkSeen.add(key);chunkBounds.push(cx,cz)}
    }else noterrain++;
   }catch(e){warn(file.name+' · chunk '+cx+', '+cz+' : '+e.message);if(e.limit){limit=true;break outer}}
  }
  update(file.name,fileIndex,1024);
 }
 const rows=collector.result();
 return {rows,counts:collector.counts,scanned,sectionsRead,paletteEntries,eligible,errors,warnings,missing,noterrain,ignored,limit,bounds:scanned?bounds:null,chunks:Int32Array.from(chunkBounds),regionCount:region.length,options:{...options}};
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function'){
 self.onmessage=async e=>{
  if(e.data?.type!=='scan')return;
  try{let result=await scan(e.data.files,e.data.options,p=>self.postMessage({type:'progress',...p}));self.postMessage({type:'result',...result},[result.rows.buffer,result.chunks.buffer])}
  catch(error){self.postMessage({type:'error',message:error?.message||String(error)})}
 };
}
if(typeof module!=='undefined'&&module.exports)module.exports={scan,NBTReader,bitsAt,pickFormat,scanNBT,decompress,inflateLZ4Raw,inflateLZ4Block,ORES};
