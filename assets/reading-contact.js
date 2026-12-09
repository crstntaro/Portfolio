export function mountReadingContact(section) {
  const form = section.querySelector('form');
  const directEmail = section.querySelector('.reading-email');
  const topic = form.elements.namedItem('topic');
  const availability = form.elements.namedItem('availability');
  const callTime = section.querySelector('.reading-call-time');
  const copy = section.querySelector('#reading-copy');
  const status = section.querySelector('.reading-form-status');

  function updateTopic() {
    const isCall = topic.value === 'Intro call';
    callTime.hidden = !isCall;
    availability.disabled = !isCall;
  }

  function draft() {
    const fields = new FormData(form);
    const message = fields.get('message').trim();
    const times = fields.get('availability')?.trim();
    const from = fields.get('email').trim();
    const body = ['Hi Cristian,', message];
    if (times) body.push('Availability and time zone: ' + times);
    body.push('Reply to: ' + from);
    return { subject: topic.value, body: body.join('\r\n\r\n') };
  }

  function notify(message) {
    status.hidden = false;
    status.textContent = message;
  }

  form.addEventListener('change', updateTopic);
  form.addEventListener('input', () => { status.hidden = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const { subject, body } = draft();
    location.href = directEmail.href + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });

  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      if (!form.reportValidity()) return;
      const { subject, body } = draft();
      try {
        await navigator.clipboard.writeText(subject + '\n\n' + body);
        notify('Message copied.');
      } catch {
        notify('Copy is unavailable. You can still open the email draft.');
      }
    });
  }

  updateTopic();
  form.hidden = false;
}
