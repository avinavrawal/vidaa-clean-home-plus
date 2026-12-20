// Exercise the verifier against a synthetic reference in an isolated test context.
const fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto');
const assert=require('node:assert/strict');
const original=Buffer.from('synthetic reference');
const sha=crypto.createHash('sha256').update(original).digest('hex');
const code=fs.readFileSync(__dirname+'/../scripts/verify-build.js','utf8')
  .replace(/const reference = '[a-f0-9]{64}'/, "const reference = '"+sha+"'");
function verify(text) {
  const files={stock:original, candidate:Buffer.from(text)};
  const mock={lstatSync:key=>({isFile:()=>!!files[key]}),readFileSync:key=>files[key]};
  let message;
  vm.runInNewContext(code,{
    require:name=>name==='node:fs'?mock:require(name),
    process:{env:{STOCK_BACKUP:'stock',CANDIDATE:'candidate'},exit(){throw Error(message)}},
    console:{error:m=>message=m,log(){}}
  });
}
const sample='throw Error("must never execute"); /* _V_M_ _V_SDK_ AlvidaaFreeMyTV OwnerVeilConfig */';
verify(sample);
assert.throws(()=>verify(original),/unchanged stock/);
assert.throws(()=>verify('void 0'),/markers/);
assert.throws(()=>verify(sample+'('),/syntax/);
console.log('Synthetic backup and candidate checks passed');
