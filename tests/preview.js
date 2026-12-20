const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const elements = {};
const element = () => ({
  style: {}, children: [], setAttribute() {},
  append(child) { this.children.push(child); },
  replaceChildren(child) { this.children = [child]; },
  getContext: () => ({createLinearGradient: () => ({addColorStop(){}}), fillRect(){},
    beginPath(){}, arc(){}, fill(){}, moveTo(){}, lineTo(){}}),
  toDataURL: () => 'data:image/jpeg;base64,AA=='
});
const context = vm.createContext({
  document: {createElement:element, getElementById: id => elements[id] ||= element()},
  innerWidth: 1280
});
context.self=context.window=context;
const read = file => fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
for (const file of ['launcher/native-core.js','launcher/native-dock.js']) vm.runInContext(read(file),context);
vm.runInContext(read('preview.html').split('<script>')[1].split('</script>')[0],context);
const flatten = node => node.children ? node.children.map(flatten).join(' ') : String(node);
assert.match(flatten(elements.tv),/Apps · Jellyfin/);
elements.right.onclick();
assert.match(flatten(elements.tv),/Apps · Stremio/);
elements.scene.onclick();
assert.match(flatten(elements.tv),/CONTINUE WATCHING.*Northern Lights/);
elements.left.onclick();
assert.match(flatten(elements.tv),/Apps · Jellyfin/);
console.log('Preview navigation passed');
