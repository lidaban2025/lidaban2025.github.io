(() => {
  'use strict';
  const root = document.getElementById('repeat-workshop');
  if (!root) return;

  const get = id => document.getElementById(id);
  const monday = get('monday-seats');
  const tuesday = get('tuesday-seats');
  const code = get('quota-code');
  const copy = get('quota-copy');
  const file = get('quota-file');
  const status = get('quota-status');
  const valid = n => /^[1-9][0-9]*$/.test(n.value) && Number.isSafeInteger(Number(n.value));

  function update() {
    const ready = valid(monday) && valid(tuesday);
    for (const input of [monday, tuesday]) input.setAttribute('aria-invalid', String(!valid(input)));
    copy.disabled = file.disabled = !ready;
    status.toggleAttribute('data-error', !ready);
    code.value = '';
    if (!ready) {
      status.textContent = 'Enter a positive whole number for each session.';
      return;
    }
    const limits = { Monday: Number(monday.value), Tuesday: Number(tuesday.value) };
    code.value = JSON.stringify({
      version: 1,
      questions: [{
        title: 'Workshop', type: 'MULTIPLE_CHOICE', labels: ['Monday', 'Tuesday'], rule: { limits }
      }]
    });
    status.textContent = 'Ready for one Workshop question.';
  }

  for (const input of [monday,tuesday]) input.addEventListener('input',update);
  copy.addEventListener('click',async () => {
    update();
    const snapshot = code.value;
    if (!snapshot) return;
    try {
      await navigator.clipboard.writeText(snapshot);
      if (code.value === snapshot) status.textContent = 'Copied. Paste into the FormGuard quota template box.';
    } catch {
      if (code.value !== snapshot) return;
      get('quota-text').open = true;
      code.focus();
      code.select();
      status.textContent = 'Copy the selected text or download the TXT file.';
    }
  });
  file.addEventListener('click', () => {
    update();
    if (!code.value) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain;charset=utf-8' }));
    link.download = 'formguard-workshop-quotas.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    status.textContent = 'Download requested. Open the TXT file and copy its contents.';
  });
  update();
  root.querySelector('.quota-controls').hidden = false;
})();
