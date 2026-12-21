// Only the reference Home module is required. This never contacts a device.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {assemble,sha,privateOutput} from '../build.mjs';
const reference='42ff3268aa9a0e65b1713439c9dad26e6f48c4d7ce1475da1e4364b71c44d9d1';
const base=fileURLToPath(new URL('../',import.meta.url));
function requireFile(file) {
  const info=fs.lstatSync(file);
  if(!info.isFile() || info.nlink!==1) throw Error('Expected a private ordinary file');
  return fs.readFileSync(file);
}
function main(){
  const action=process.argv[2];
  if(!['--build','--verify'].includes(action)) throw Error('Unknown mode');
  const stockDir=privateOutput('.private/stock');
  const out=privateOutput('.private/plus-home');
  const stock=requireFile(path.join(stockDir,'home.js'));
  if(sha(stock)!==reference) throw Error('Unexpected original');
  const config=JSON.parse(fs.readFileSync(path.join(base,'config.build.example.json'),'utf8'));
  const metadataPath=path.resolve('.private/metadata.json');
  const metadata=fs.existsSync(metadataPath)?JSON.parse(requireFile(metadataPath).toString()):{};
  const built=assemble(stock,null,config,{homeOnly:true,metadata})['home.js'];
  const target=path.join(out,'home.js');
  if(action==='--build'){
    fs.mkdirSync(out,{mode:0o700});
    fs.writeFileSync(target,built,{flag:'wx',mode:0o600});
    console.log('Created .private/plus-home/home.js. Keep it private. Nothing was sent to the TV.');
  }else{
    if(sha(requireFile(target))!==sha(built)) throw Error('Changed candidate');
    console.log('Private Home matches this source, original and metadata.');
  }
}
try{main();}catch{
  console.error('Stopped. Check the reference original, optional metadata and private paths. Build requires a fresh .private/plus-home folder. Verification requires an unchanged build. See docs/INSTALL.md.');
  process.exitCode=1;
}
