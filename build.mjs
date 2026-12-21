#!/usr/bin/env node
/* Adapted from nineodernein/hisense-vidaa-clean-home build.mjs
 * at 572e5d5058fa1623c4e80597c6877ed42990d3a3.
 * Offline only. OEM bytes enter a private build, never the public source tree.
 * See LICENSE-SCOPE.md and docs/PORTING.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
export const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const fileName=/^[a-z0-9][a-z0-9._-]{0,100}\.(?:mp4|png|jpg|jpeg|webp)$/i;
export function validateConfig(c){
 if(!c||c.version!==1||!Array.isArray(c.media)||typeof c.icons!=='object'||!c.icons)throw Error('Invalid config schema');
 if(c.storeAppId!==null&&!/^[0-9]{1,8}$/.test(c.storeAppId))throw Error('Invalid storeAppId');
 const result={version:1,storeAppId:c.storeAppId,icons:{},media:[],defaults:{home:null,saver:null}};
 const ids=new Set();
 for(const [id,name] of Object.entries(c.icons)){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||typeof name!=='string'||!fileName.test(name)||/\.mp4$/i.test(name))throw Error('Invalid local icon');
  result.icons[id]=name;
 }
 for(const m of c.media){
  if(!m||!/^[a-z0-9_-]{1,40}$/.test(m.id)||ids.has(m.id)||typeof m.label!=='string'||!m.label.trim()||m.label.length>80)throw Error('Invalid media identity');
  if(!fileName.test(m.video)||!m.video.toLowerCase().endsWith('.mp4')||!fileName.test(m.poster)||/\.mp4$/i.test(m.poster))throw Error('Only local MP4 + raster poster allowed');
  if(!Number.isFinite(m.cycle)||m.cycle<2||m.cycle>1800)throw Error('Invalid loop cycle');
  ids.add(m.id);result.media.push({id:m.id,label:m.label,video:m.video,poster:m.poster,cycle:m.cycle});
 }
 for(const k of ['home','saver']){
  const id=c.defaults&&c.defaults[k];
  if(id!=null&&!ids.has(id))throw Error('Unknown default '+k);
  result.defaults[k]=id||null;
 }
 return result;
}
export function validateMetadata(value={}){
 const result={};
 for(const key of ['tmdbKey','traktClientId']){
  if(value[key]!==undefined&&typeof value[key]!=='string')throw Error('Invalid metadata value');
  result[key]=value[key]||'';
 }
 if(Object.keys(value).some(key=>!['tmdbKey','traktClientId'].includes(key)))throw Error('Unknown metadata field');
 return result;
}
export function verifiedStock(home,saver,profile){
 for(const [name,data] of Object.entries({home,saver}))if(sha(data)!==profile.stock[name])throw Error('Unsupported '+name+' hash. Stop; do not change the profile to force installation.');
}
// Pure assembly is shared by the production build and synthetic bundle tests.
// It is not an alternate installer; the CLI always verifies the fixed profile first.
export function assemble(home,saver,configuration,options={}){
 const config=validateConfig(configuration);
 const adapter=options.adapter||'current-show-apps-v1';
 if(!['current-show-apps-v1','app-list-v1'].includes(adapter))throw Error('Unknown SDK adapter');
 const base=options.assetBase||'file:///hisenseUI/static/vidaa-clean-home/';
 if(!/^file:\/\/\/[A-Za-z0-9_/-]+\/$/.test(base))throw Error('Invalid local asset base');
 const excluded=options.excludedAppIds||['206'];
 if(!Array.isArray(excluded)||excluded.some(id=>typeof id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(id)))throw Error('Invalid excluded app IDs');
 const generated='self.CleanHomeConfig='+JSON.stringify(config)+';\nself.OwnerVeilConfig='+JSON.stringify(validateMetadata(options.metadata))+';\nself.OwnerDebug=false;\n'+
  'self.CleanHomeAdapter='+JSON.stringify(adapter)+';\nself.OwnerAssetBase='+JSON.stringify(base)+';\n'+
  'self.CleanHomeExcludedAppIds='+JSON.stringify(excluded)+';\n';
 const src=n=>fs.readFileSync(path.join(root,n),'utf8');
 const launcher=n=>src('launcher/'+n);
 const license=['LICENSE-SCOPE.md','LICENSE','LICENSE.alvidaa.txt','LICENSE.free-my-tv.txt','LICENSE.metal-fx.txt'].map(src).join('\n');
 const common=generated+launcher('native-media.js')+'\n;\n'+launcher('native-video.js');
 const homeParts=['native-platform.js','native-core.js','native-dock.js','native-actions.js','native-entry.js'];
 const bundles={
  'home.js':'/*\n'+license+'\n*/\n'+home.toString()+'\n;\n'+common+'\n;\n'+homeParts.map(launcher).join('\n;\n'),
 };
 if(!options.homeOnly)bundles['saver.js']=saver.toString()+'\n;\n'+common+'\n;\n'+launcher('native-saver.js');
 for(const [name,data] of Object.entries(bundles))new vm.Script(data,{filename:name});
 return bundles;
}
// Resolve macOS /var aliases at the project root, while rejecting symlinks
// within the private tree. Private inputs and outputs never leave that tree.
function privateDirectory(name,privateRoot=path.resolve('.private')){
 const rootPath=path.resolve(privateRoot), target=path.resolve(name);
 if(target!==rootPath&&!target.startsWith(rootPath+path.sep))throw Error('Path must be below .private/');
 let rootIdentity;
 try{if(fs.lstatSync(rootPath).isSymbolicLink())throw Error('Private root cannot be a symlink');rootIdentity=fs.realpathSync(rootPath);}
 catch(e){if(e.code!=='ENOENT')throw e;rootIdentity=path.join(fs.realpathSync(path.dirname(rootPath)),path.basename(rootPath));}
 let current=rootIdentity;
 for(const part of ['',...path.relative(rootPath,target).split(path.sep).filter(Boolean)]){
  if(part)current=path.join(current,part);
  try{const info=fs.lstatSync(current);if(info.isSymbolicLink()||!info.isDirectory())throw Error('Private ancestors must be real directories');}
  catch(e){if(e.code!=='ENOENT')throw e;}
 }
 return current;
}
function privateFile(name){
 const file=path.resolve(name), dir=privateDirectory(path.dirname(file));
 const resolved=path.join(dir,path.basename(file)), info=fs.lstatSync(resolved);
 if(info.isSymbolicLink()||!info.isFile())throw Error('Expected an ordinary private file');
 return resolved;
}
export function privateOutput(out,privateRoot=path.resolve('.private')){
 const target=path.resolve(out), rootPath=path.resolve(privateRoot);
 if(target===rootPath||!target.startsWith(rootPath+path.sep))throw Error('Build output must be below .private/ to avoid publishing OEM code');
 return privateDirectory(target,rootPath);
}
function main(){
 const args=process.argv.slice(2),opt={};
 for(let i=0;i<args.length;i+=2){
  if(!['--stock-home','--stock-saver','--config','--profile','--metadata','--media-dir','--out'].includes(args[i])||!args[i+1])throw Error('Unknown or incomplete argument');
  opt[args[i]]=args[i+1];
 }
 const home=fs.readFileSync(privateFile(opt['--stock-home']||'.private/stock/home.js'));
 const saver=fs.readFileSync(privateFile(opt['--stock-saver']||'.private/stock/saver.js'));
 const profile=JSON.parse(fs.readFileSync(privateFile(opt['--profile']||'.private/profile.json'),'utf8'));
 if(!profile||typeof profile.id!=='string'||!profile.stock||!['home','saver'].every(k=>/^[a-f0-9]{64}$/.test(profile.stock[k])))throw Error('Invalid private profile');
 verifiedStock(home,saver,profile);
 const config=validateConfig(JSON.parse(fs.readFileSync(opt['--config']?privateFile(opt['--config']):path.join(root,'config.build.example.json'),'utf8')));
 const out=privateOutput(opt['--out']||'.private/build');
 if(fs.existsSync(out))throw Error('Output already exists; choose a new .private/build-... directory');
 const assets=new Map(['metal-icon-atlas.png','metal-tab-atlas.png'].map(n=>[n,fs.readFileSync(path.join(root,'assets',n))]));
 const mediaDir=path.resolve(opt['--media-dir']||'.private/media');
 if(opt['--media-dir']||Object.keys(config.icons).length||config.media.length)privateDirectory(mediaDir);
 const names=[...Object.values(config.icons),...config.media.flatMap(m=>[m.video,m.poster])];
 for(const n of names){
  const f=path.join(mediaDir,n);
  if(fs.lstatSync(f).isSymbolicLink()||!fs.statSync(f).isFile()||!fs.realpathSync(f).startsWith(fs.realpathSync(mediaDir)+path.sep))throw Error('Asset must be an ordinary file inside media directory');
  assets.set(n,fs.readFileSync(f));
 }
 const metadata=opt['--metadata']?validateMetadata(JSON.parse(fs.readFileSync(privateFile(opt['--metadata']),'utf8'))):{};
 const bundles=assemble(home,saver,config,{metadata});
 fs.mkdirSync(out,{recursive:true,mode:0o700});fs.mkdirSync(path.join(out,'assets'),{mode:0o700});
 const manifest={profile:profile.id,stock:profile.stock,containsPrivateVendorCode:true,publicRelease:false,files:{},assetsBytes:0};
 for(const [name,data] of Object.entries(bundles)){fs.writeFileSync(path.join(out,name),data,{mode:0o600});manifest.files[name]=sha(data);}
 for(const [name,data] of assets){fs.writeFileSync(path.join(out,'assets',name),data,{mode:0o600});manifest.files['assets/'+name]=sha(data);manifest.assetsBytes+=data.length;}
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o600});
 console.log(JSON.stringify({built:out,profile:profile.id,assetsBytes:manifest.assetsBytes,tvContacted:false,publicRelease:false}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{main();}catch(e){console.error(e.message);process.exitCode=1;}
}
