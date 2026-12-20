// In-app replacements for window.confirm / window.prompt. Both return promises and clean up
// after themselves; Escape, the backdrop and Cancel all resolve to "no answer".
function sheet(html) {
  const d = document.createElement('dialog');
  d.className = 'choice-sheet ask-sheet';
  d.setAttribute('aria-labelledby', 'ask-title');
  d.innerHTML = html;
  return d;
}
const show = (d, focusSel) => { document.body.append(d); d.showModal(); d.querySelector(focusSel)?.focus(); };

export function askConfirm({ title, body = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise(resolve => {
    const d = sheet('<header><h2 id="ask-title"></h2></header><p class="ask-body"></p><div class="row stretch"><button type="button" class="secondary" data-no></button><button type="button" data-yes></button></div>');
    d.querySelector('#ask-title').textContent = title;
    d.querySelector('.ask-body').textContent = body;
    d.querySelector('.ask-body').hidden = !body;
    d.querySelector('[data-no]').textContent = cancelLabel;
    const yes = d.querySelector('[data-yes]'); yes.textContent = confirmLabel; yes.className = danger ? 'danger' : 'primary';
    let answer = false;
    d.addEventListener('close', () => { d.remove(); resolve(answer); }, { once: true });
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-no]')) d.close();
      else if (e.target.closest('[data-yes]')) { answer = true; d.close(); }
    });
    show(d, '[data-no]');
  });
}

// Resolves to the trimmed text, or null if cancelled. `validate` returns an error string or ''.
export function askText({ title, label, value = '', maxLength = 48, confirmLabel = 'Save', validate = () => '', allowEmpty = false }) {
  return new Promise(resolve => {
    const d = sheet('<form method="dialog" class="ask-form"><header><h2 id="ask-title"></h2></header><label class="ask-field"><span></span><input type="text" autocomplete="off" enterkeyhint="done"></label><p class="ask-error" role="alert" hidden></p><div class="row stretch"><button type="button" class="secondary" data-no>Cancel</button><button type="submit" class="primary" data-yes></button></div></form>');
    d.querySelector('#ask-title').textContent = title;
    d.querySelector('.ask-field span').textContent = label;
    d.querySelector('[data-yes]').textContent = confirmLabel;
    const input = d.querySelector('input'), err = d.querySelector('.ask-error');
    input.value = value; input.maxLength = maxLength; input.setAttribute('aria-label', label);
    let answer = null;
    d.addEventListener('close', () => { d.remove(); resolve(answer); }, { once: true });
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) d.close(); });
    d.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value.trim(), problem = !v ? (allowEmpty ? '' : 'Enter a name.') : validate(v);
      if (problem) { err.textContent = problem; err.hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
      answer = v; d.close();
    });
    input.addEventListener('input', () => { err.hidden = true; input.removeAttribute('aria-invalid'); });
    show(d, 'input');
  });
}
