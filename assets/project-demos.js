/* Small, working interface studies. These are illustrative demos, not project screenshots. */
export function mountProjectDemos(root = document) {
  const disposers = [];
  const listen = (target, type, callback) => {
    target.addEventListener(type, callback);
    disposers.push(() => target.removeEventListener(type, callback));
  };

  root.querySelectorAll('[data-demo="survey"]').forEach(host => {
    if (host.dataset.demoMounted) return;
    host.dataset.demoMounted = 'true';
    host.classList.add('demo-survey');
    host.innerHTML = `<div class="demo-caption"><span>INTERACTIVE STUDY</span><span>TRY THE FLOW <span aria-hidden="true">↓</span></span></div>
      <div class="demo-survey-paper">
        <div class="demo-survey-top"><span class="demo-survey-mark" aria-hidden="true">NH<span>／</span></span><span class="demo-step-label">QUESTION <b>01</b> / 02</span></div>
        <div class="demo-progress" aria-hidden="true"><span></span></div>
        <div class="demo-survey-stage"></div>
        <div class="demo-survey-bottom"><span class="demo-private"><svg viewBox="0 0 14 16" aria-hidden="true"><path d="M3 7V4a4 4 0 0 1 8 0v3M2 7h10v8H2z"/></svg>Demo only · no data sent</span><button class="demo-survey-next" type="button" disabled>Continue <span aria-hidden="true">→</span></button></div>
      </div>`;
    const stage = host.querySelector('.demo-survey-stage');
    const next = host.querySelector('.demo-survey-next');
    const progress = host.querySelector('.demo-progress span');
    const top = host.querySelector('.demo-step-label');
    let step = 1;
    let answer = '';
    let feedback = '';

    const render = (focus = false) => {
      stage.classList.remove('demo-stage-enter');
      if (step === 1) {
        stage.innerHTML = `<p class="demo-question-index">YOUR EXPERIENCE MATTERS</p><h4 tabindex="-1">How was your<br>experience?</h4><div class="demo-survey-options" role="group" aria-label="Rate your experience"><button type="button" data-answer="Excellent" aria-pressed="false"><span aria-hidden="true">✦</span>Excellent</button><button type="button" data-answer="Good" aria-pressed="false"><span aria-hidden="true">◉</span>Good</button><button type="button" data-answer="Could be better" aria-pressed="false"><span aria-hidden="true">◌</span>Could be better</button></div>`;
        stage.querySelectorAll('[data-answer]').forEach(button => {
          button.setAttribute('aria-pressed', String(button.dataset.answer === answer));
          button.onclick = () => {
            answer = button.dataset.answer;
            stage.querySelectorAll('[data-answer]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
            next.disabled = false;
          };
        });
        top.innerHTML = 'QUESTION <b>01</b> / 02';
        progress.style.width = '50%';
        next.innerHTML = 'Continue <span aria-hidden="true">→</span>';
        next.disabled = !answer;
      } else if (step === 2) {
        stage.innerHTML = `<p class="demo-question-index">A LITTLE MORE CONTEXT</p><h4 tabindex="-1">What could we<br>do better?</h4><label class="demo-feedback-label">Your thoughts <span>(optional)</span><textarea rows="2" maxlength="300" placeholder="Write a short note…" aria-label="Your thoughts, optional"></textarea></label>`;
        stage.querySelector('textarea').value = feedback;
        stage.querySelector('textarea').oninput = event => { feedback = event.target.value; };
        top.innerHTML = 'QUESTION <b>02</b> / 02';
        progress.style.width = '100%';
        next.innerHTML = 'Finish study <span aria-hidden="true">→</span>';
        next.disabled = false;
      } else {
        stage.innerHTML = `<div class="demo-survey-done"><span class="demo-done-symbol" aria-hidden="true">✓</span><p class="demo-question-index">THAT'S THE WHOLE FLOW</p><h4 tabindex="-1">Every response.<br>A clearer picture.</h4><p>Your demo response stayed in this browser.</p></div>`;
        top.textContent = 'COMPLETE';
        progress.style.width = '100%';
        next.innerHTML = 'Try again <span aria-hidden="true">↺</span>';
        next.disabled = false;
      }
      requestAnimationFrame(() => stage.classList.add('demo-stage-enter'));
      if (focus) stage.querySelector('h4').focus({ preventScroll: true });
    };
    listen(next, 'click', () => {
      if (step === 1 && !answer) return;
      if (step === 3) { step = 1; answer = ''; feedback = ''; }
      else step++;
      render(true);
    });
    render();
  });

  root.querySelectorAll('[data-demo="documents"]').forEach(host => {
    if (host.dataset.demoMounted) return;
    host.dataset.demoMounted = 'true';
    host.classList.add('demo-documents');
    host.innerHTML = `<div class="demo-caption"><span>INTERACTIVE STUDY</span><span>CHANGE THE DOCUMENT <span aria-hidden="true">↓</span></span></div>
      <div class="demo-document-shell">
        <div class="demo-document-toolbar"><span class="demo-document-brand">cg<span>.dev</span></span><div class="demo-document-tabs" role="tablist" aria-label="Document preview type"><button id="demo-invoice-tab" role="tab" type="button" aria-selected="true" tabindex="0" data-document="Invoice">Invoice</button><button id="demo-quotation-tab" role="tab" type="button" aria-selected="false" tabindex="-1" data-document="Quotation">Quote</button><button id="demo-proposal-tab" role="tab" type="button" aria-selected="false" tabindex="-1" data-document="Proposal">Proposal</button></div></div>
        <div class="demo-document-paper" id="demo-document-panel" role="tabpanel" aria-labelledby="demo-invoice-tab">
          <div class="demo-document-title-row"><h4>Invoice<span>INV—001</span></h4><span class="demo-draft">DRAFT</span></div>
          <div class="demo-document-address"><div><span>PREPARED FOR</span><strong>Sample client</strong></div><div><span>PREPARED BY</span><strong>Independent studio</strong></div></div>
          <div class="demo-line-item demo-line-head"><span>DESCRIPTION</span><span>QTY</span><span>AMOUNT</span></div>
          <div class="demo-line-item"><span class="demo-service-name">Web development<small>Sample service</small></span><div class="demo-quantity" role="group" aria-label="Development quantity"><button type="button" data-quantity="-1" aria-label="Decrease development quantity">−</button><output aria-label="Quantity">1</output><button type="button" data-quantity="1" aria-label="Increase development quantity">+</button></div><span class="demo-line-amount">₱1,500</span></div>
          <div class="demo-document-total"><span>Sample total</span><output aria-label="Document total" aria-live="polite">₱1,500<span>.00</span></output></div>
          <div class="demo-document-footer"><span>01 / 01</span><span>SAMPLE DOCUMENT · NOT AN ACTUAL INVOICE</span></div>
        </div>
      </div>`;
    const typeTabs = [...host.querySelectorAll('[data-document]')];
    typeTabs.forEach(tab => tab.setAttribute('aria-controls', 'demo-document-panel'));
    const title = host.querySelector('.demo-document-title-row h4');
    const paper = host.querySelector('.demo-document-paper');
    const codes = { Invoice: 'INV', Quotation: 'QUO', Proposal: 'PRO' };
    let quantity = 1;
    function selectType(tab, focus = false) {
      typeTabs.forEach(button => {
        button.setAttribute('aria-selected', String(button === tab));
        button.tabIndex = button === tab ? 0 : -1;
      });
      const heading = document.createTextNode(tab.dataset.document);
      const code = document.createElement('span');
      code.textContent = `${codes[tab.dataset.document]}—001`;
      title.replaceChildren(heading, code);
      paper.setAttribute('aria-labelledby', tab.id);
      if (focus) tab.focus();
    }
    typeTabs.forEach((tab, index) => {
      listen(tab, 'click', () => selectType(tab));
      listen(tab, 'keydown', event => {
        let nextIndex;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % typeTabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index + typeTabs.length - 1) % typeTabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = typeTabs.length - 1;
        if (nextIndex === undefined) return;
        event.preventDefault();
        selectType(typeTabs[nextIndex], true);
      });
    });
    const quantityButtons = [...host.querySelectorAll('[data-quantity]')];
    function updateQuantity() {
      host.querySelector('.demo-quantity output').textContent = quantity;
      const amount = `₱${(quantity * 1500).toLocaleString('en-PH')}`;
      host.querySelector('.demo-line-amount').textContent = amount;
      const decimals = document.createElement('span');
      decimals.textContent = '.00';
      host.querySelector('.demo-document-total output').replaceChildren(document.createTextNode(amount), decimals);
      quantityButtons[0].disabled = quantity <= 1;
      quantityButtons[1].disabled = quantity >= 9;
    }
    quantityButtons.forEach(button => listen(button, 'click', () => {
      quantity = Math.max(1, Math.min(9, quantity + Number(button.dataset.quantity)));
      updateQuantity();
    }));
    updateQuantity();
  });
  return () => disposers.forEach(dispose => dispose());
}
