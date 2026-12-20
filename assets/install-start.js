(() => {
  function showPlan() {
    if (location.hash !== '#choice-plans') return;
    const plan = document.getElementById('choice-plans');
    const section = plan?.closest('details');
    if (section) { section.open = true; plan.scrollIntoView({ block: 'start' }); }
  }
  showPlan();
  window.addEventListener('hashchange', showPlan);
  for (const handoff of document.querySelectorAll('.setup-handoff[data-setup]')) {
    const path = handoff.dataset.setup;
    if (!['/formguard/', '/formflow/', '/formranger/', '/install',
      '/formguard/test-google-forms-response-limit-before-launch',
      '/formranger/test-google-forms-dynamic-choices-before-launch'].includes(path)) continue;
    const link = 'https://formsuite.dev' + path;
    const button = handoff.querySelector('button');
    const result = handoff.querySelector('.setup-result');
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link);
        result.textContent = 'Copied. Open this link on your computer.';
      } catch {
        const input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.setAttribute('aria-label', 'Setup link');
        input.value = link;
        result.textContent = 'Copy this address and open it on your computer.';
        result.append(input);
        input.focus();
        input.select();
      }
    });
  }
})();
