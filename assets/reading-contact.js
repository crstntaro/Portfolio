export function mountReadingContact(section) {
  const form = section.querySelector('form');
  const topic = form.elements.namedItem('topic');
  const email = form.elements.namedItem('email');
  const message = form.elements.namedItem('message');
  const availability = form.elements.namedItem('availability');
  const honey = form.elements.namedItem('_honey');
  const replyTo = form.elements.namedItem('_replyto');
  const callTime = section.querySelector('.reading-call-time');
  const copy = section.querySelector('#reading-copy');
  const status = section.querySelector('.reading-form-status');
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit.querySelector('[data-submit-label]');
  const stopWaiting = form.querySelector('#reading-stop-waiting');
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
  function restoreControls() {
    sending = false;
    submit.disabled = false;
    copy.disabled = false;
    stopWaiting.hidden = true;
    form.removeAttribute('aria-busy');
    submitLabel.textContent = 'Send message';
    updateTopic();
  }

  function stopConfirmation() {
    if (!sending) return;
    window.stop();
    restoreControls();
    notify('Confirmation was interrupted. Your message may already be on its way. Wait before sending it again, or email me directly.', 'unconfirmed');
  }

  form.addEventListener('submit', event => {
    if (sending) {
      event.preventDefault();
      return;
    }
    updateTopic();
    if (!valid()) {
      event.preventDefault();
      return;
    }
    if (honey.value) {
      event.preventDefault();
      notify('Please leave the website field empty and try again.', 'error');
      return;
    }

    email.value = email.value.trim();
    message.value = message.value.trim();
    availability.value = availability.value.trim();
    replyTo.value = email.value;
    replyTo.disabled = false;
    form.elements.namedItem('_subject').value = 'Portfolio: ' + topic.value;

    // Keep named fields enabled: the browser serializes them after this handler.
    sending = true;
    form.setAttribute('aria-busy', 'true');
    submit.disabled = true;
    copy.disabled = true;
    stopWaiting.hidden = false;
    submitLabel.textContent = 'Sending…';
    notify('Submitting your message. Please wait for the confirmation page.', 'sending');
    // Let the browser POST normally and follow the service's return redirect.
    // No cross-origin response parsing, deadline, or automatic retry is needed.
  });

  stopWaiting.addEventListener('click', stopConfirmation);
  window.addEventListener('keydown', event => {
    if (sending && event.key === 'Escape') {
      event.preventDefault();
      stopConfirmation();
    }
  });
  window.addEventListener('pageshow', () => {
    restoreControls();
    status.hidden = true;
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
