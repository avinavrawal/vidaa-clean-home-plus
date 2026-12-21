'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const form = {
  addEventListener(type, handler) {
    assert.equal(type, 'submit');
    this.submit = handler;
  }
};
const result = {
  replaceChildren(...children) {
    this.children = children;
  }
};
const model = { value: '' };
const firmware = { value: '' };
const elements = { compatibility: form, result, model, firmware };
const document = {
  getElementById: id => elements[id],
  createElement: () => ({})
};

vm.runInNewContext(fs.readFileSync('start.js', 'utf8'), { document });

for (const [retailModel, version, matches] of [
  [' Toshiba 55m650me ', ' v0000.09.09c.p0930 ', true],
  ['55M650ME', 'V0000.09.09C.P0931', false],
  ['55U7Q', 'V0000.09.09C.P0930', false]
]) {
  model.value = retailModel;
  firmware.value = version;
  let stayedLocal = false;
  form.submit({ preventDefault: () => { stayedLocal = true; } });
  assert.ok(stayedLocal);
  assert.match(result.children[0].textContent, matches ? /^Matches/ : /outside the reference/);
  assert.match(result.children[1].href, matches ? /^docs\/INSTALL/ : /^https:\/\/github\.com\//);
}
console.log('Start page reference routing passed');
