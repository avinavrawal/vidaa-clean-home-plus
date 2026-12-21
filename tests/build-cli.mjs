import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const builder=fileURLToPath(new URL('../build.mjs',import.meta.url));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'clean-home-cli-'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const run=(...args)=>spawnSync(process.execPath,[builder,...args],{cwd:temp,encoding:'utf8'});
try {
 const priv=path.join(temp,'.private');
 fs.mkdirSync(path.join(priv,'stock'),{recursive:true});
 const home='self._V_M_={launcher:function(){return {route:[]};}};';
 const saver='self._V_M_={};';
 fs.writeFileSync(path.join(priv,'stock/home.js'),home);
 fs.writeFileSync(path.join(priv,'stock/saver.js'),saver);
 const profile={id:'synthetic-test',stock:{home:sha(home),saver:sha(saver)}};
 fs.writeFileSync(path.join(priv,'profile.json'),JSON.stringify(profile));
 let result=run();
 assert.equal(result.status,0,result.stderr);
 const manifest=JSON.parse(fs.readFileSync(path.join(priv,'build/manifest.json')));
 assert.equal(manifest.publicRelease,false);
 assert.equal(manifest.containsPrivateVendorCode,true);
 for(const [name,hash] of Object.entries(manifest.files))
  assert.equal(sha(fs.readFileSync(path.join(priv,'build',name))),hash);
 assert.notEqual(run().status,0,'Existing output must not be overwritten');
 assert.notEqual(run('--out','public').status,0,'Public output must be rejected');
 fs.writeFileSync(path.join(priv,'stock/home.js'),'changed');
 assert.notEqual(run('--out','.private/other').status,0,'Changed stock must be rejected');
 fs.unlinkSync(path.join(priv,'stock/home.js'));
 fs.symlinkSync(path.join(priv,'stock/saver.js'),path.join(priv,'stock/home.js'));
 assert.notEqual(run('--out','.private/other').status,0,'Symlink input must be rejected');
 assert.equal(fs.existsSync(path.join(temp,'public')),false);
 assert.equal(fs.existsSync(path.join(priv,'other')),false);
} finally {fs.rmSync(temp,{recursive:true,force:true});}
console.log('Private build CLI checks passed with synthetic modules.');
