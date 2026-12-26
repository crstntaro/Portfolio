export function mountReadingContact(section) {
  const form = section.querySelector('form');
  const topic = form.elements.namedItem('topic');
  const email = form.elements.namedItem('email');
  const message = form.elements.namedItem('message');
  const availability = form.elements.namedItem('availability');
  const honey = form.elements.namedItem('_honey');
  const callTime = section.querySelector('.reading-call-time');
  const copy = section.querySelector('#reading-copy');
  const status = section.querySelector('.reading-form-status');
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit.querySelector('[data-submit-label]');
  const endpoint = new URL(form.action);
  endpoint.pathname = '/ajax' + endpoint.pathname;
  let sending = false;

  function updateTopic() {
    const isCall = topic.value === 'Intro call';
    callTime.hidden = !isCall;
    availability.disabled = !isCall;
  }

  function valid() {
    message.setCustomValidity(message.value.trim() ? '' : 'Please include a message.');
    return form.reportValidity();
  }

  function draft() {
    const body = ['Hi Cristian,', message.value.trim()];
    if (topic.value === 'Intro call' && availability.value.trim()) {
      body.push('Availability and time zone: ' + availability.value.trim());
    }
    body.push('Reply to: ' + email.value.trim());
    return { subject: topic.value, body: body.join('\r\n\r\n') };
  }

  function notify(text, state) {
    status.hidden = false;
    status.dataset.state = state;
    status.textContent = text;
  }

  form.addEventListener('change', updateTopic);
  form.addEventListener('input', () => {
    message.setCustomValidity('');
    if (!sending) status.hidden = true;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !valid()) return;
    if (honey.value) {
      notify('Please leave the website field empty and try again.', 'error');
      return;
    }

    const payload = Object.fromEntries(new FormData(form));
    payload.email = email.value.trim();
    payload.message = message.value.trim();
    payload._replyto = payload.email;
    payload._subject = 'Portfolio: ' + topic.value;

    const controls = [...form.elements].filter(control => 'disabled' in control)
      .map(control => ({ control, disabled: control.disabled }));
    controls.forEach(({ control }) => { control.disabled = true; });
    sending = true;
    form.setAttribute('aria-busy', 'true');
    submitLabel.textContent = 'Sending…';
    notify('Sending your message…', 'sending');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(endpoint.href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
        credentials: 'omit',
      });
      const result = await response.json();
      // The provider also returns HTTP 200 and the string "false" for errors.
      if (!response.ok || ![true, 'true'].includes(result.success)) {
        if (/activat/i.test(String(result.message || ''))) {
          notify('The contact form is still being connected. Please email me directly for now. Your message is still here.', 'error');
        } else {
          notify('Your message couldn’t be sent. Please try again or email me directly. Your message is still here.', 'error');
        }
        return;
      }
      form.reset();
      notify('Thanks—your message has been submitted. I’ll reply to the email you provided.', 'success');
    } catch {
      notify('We couldn’t confirm your submission. Please try again or email me directly. Your message is still here.', 'error');
    } finally {
      clearTimeout(timeout);
      controls.forEach(({ control, disabled }) => { control.disabled = disabled; });
      sending = false;
      form.removeAttribute('aria-busy');
      submitLabel.textContent = 'Send message';
      updateTopic();
    }
  });

  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      if (sending || !valid()) return;
      const { subject, body } = draft();
      try {
        await navigator.clipboard.writeText(subject + '\n\n' + body);
        notify('Message copied.', 'copied');
      } catch {
        notify('Copy is unavailable. You can select your message or email me directly.', 'error');
      }
    });
  }

  updateTopic();
}
