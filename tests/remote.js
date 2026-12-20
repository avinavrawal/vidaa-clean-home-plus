const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const html = fs.readFileSync(require('node:path').join(__dirname,'../remote/remote.html'),'utf8');
const elements = {};
const el = () => ({style:{},value:'',addEventListener(){},focus(){}});
const context = vm.createContext({
  location:{protocol:'file:',search:''}, URLSearchParams, navigator:{},
  document:{getElementById:id=>elements[id] ||= el(),querySelectorAll:()=>[],addEventListener(){}},
  addEventListener(){},clearTimeout(){}
});
context.window=context;
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(match[1],context);
assert.equal(elements.state.textContent,'Offline demo');
elements.text.value='sample';
elements.send.onclick();
assert.match(elements.where.textContent,/Search/);
console.log('Remote demo passed without network APIs');
