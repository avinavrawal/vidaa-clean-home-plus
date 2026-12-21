// Inspect local files as data only. Never print bundle contents or execute vendor code.
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const reference = '42ff3268aa9a0e65b1713439c9dad26e6f48c4d7ce1475da1e4364b71c44d9d1';
function stop(reason) {
  console.error('Stop: ' + reason);
  process.exit(1);
}
function read(file, label) {
  try {
    if (fs.lstatSync(file).isFile()) return fs.readFileSync(file);
  } catch {}
  stop('Missing or unreadable ' + label);
}
const stock = read(process.env.STOCK_BACKUP, 'private original at .private/stock/home.js. See docs/RECOVERY.md.');
if (crypto.createHash('sha256').update(stock).digest('hex') !== reference)
  stop('Original differs from the reference. Do not override the fingerprint.');
const candidate = read(process.env.CANDIDATE, '.private/plus-home/home.js. This requires private integration. See docs/PORTING.md.');
if (stock.equals(candidate)) stop('The candidate is unchanged stock.');
const source = candidate.toString('utf8');
if (!['_V_M_', '_V_SDK_', 'AlvidaaFreeMyTV', 'OwnerVeilConfig'].every(name => source.includes(name)))
  stop('Expected launcher or Plus configuration markers are missing. Review docs/PORTING.md.');
try { new vm.Script(source); } catch { stop('Candidate syntax check failed. Review the private build locally.'); }
console.log('Reference backup, candidate markers and syntax checked. No bundle was executed.');
