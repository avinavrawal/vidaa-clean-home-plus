'use strict';

const form = document.getElementById('compatibility');
const result = document.getElementById('result');

form.addEventListener('submit', event => {
  event.preventDefault();
  const model = document.getElementById('model').value.trim().toUpperCase();
  const firmware = document.getElementById('firmware').value.trim().toUpperCase();
  const reference = /^(?:TOSHIBA\s+)?55M650ME$/.test(model) &&
    firmware === 'V0000.09.09C.P0930';
  const summary = document.createElement('p');
  const next = document.createElement('a');

  if (reference) {
    summary.textContent = 'Matches the reference model and software version. The public package still needs a fresh-install trial. Review the private build, authorised access and independent recovery requirements before continuing.';
    next.href = 'docs/INSTALL.md#before-a-tv-install';
    next.textContent = 'See setup requirements';
  } else {
    summary.textContent = 'This model and software version are outside the reference profile. Use the demos and request a compatibility review before attempting deployment.';
    next.href = 'https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml';
    next.textContent = 'Request a compatibility review';
  }

  result.replaceChildren(summary, next);
});
