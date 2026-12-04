import { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import useReveal from '../hooks/useReveal';
import { profile } from '../content';
import { SectionTag } from './Sigil';
import './contact.css';

const socials = [
  { id: 'github', label: 'GitHub', href: profile.github },
  { id: 'linkedin', label: 'LinkedIn', href: profile.linkedin },
];

export default function Contact() {
  const ref = useReveal();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const statusRef = useRef(null);

  /* status line pops in */
  useEffect(() => {
    if ((status !== 'sent' && status !== 'error') || !statusRef.current) return undefined;
    const a = animate(statusRef.current, {
      opacity: [0, 1],
      y: [8, 0],
      duration: 500,
      ease: 'out(3)',
    });
    return () => a.cancel();
  }, [status]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    // No form-backend key configured → fall back to the visitor's mail app.
    if (!profile.web3formsKey) {
      const subject = encodeURIComponent(form.subject || `Portfolio message from ${form.name}`);
      const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`);
      window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
      return;
    }

    setStatus('sending');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: profile.web3formsKey,
          name: form.name,
          email: form.email,
          subject: form.subject || `Portfolio message from ${form.name}`,
          message: form.message,
          from_name: 'Portfolio Contact Form',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus('sent');
        setForm({ name: '', email: '', subject: '', message: '' });
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  const submitLabel =
    status === 'sending' ? 'Sending…' : status === 'sent' ? 'Sent' : 'Send message';

  const fieldClass = (name) => `contact__field ${form[name] ? 'has-value' : ''}`;

  return (
    <section className="section contact" id="contact" ref={ref}>
      <div className="container">
        <SectionTag sigil="signal" index="05" className="reveal">
          Open channel
        </SectionTag>
        <h2 className="section__title reveal">Get in touch</h2>
        <div className="contact__grid">
          <div className="contact__info">
            <p className="contact__invite reveal">
              Have a project, a role, or a question? Mail me. I usually reply within a day.
            </p>

            <div className="contact__rows">
              <div className="contact__row reveal" style={{ '--reveal-delay': '0.08s' }}>
                <span className="contact__label">Email</span>
                <a className="contact__link" href={`mailto:${profile.email}`}>
                  {profile.email}
                </a>
              </div>
              <div className="contact__row reveal" style={{ '--reveal-delay': '0.16s' }}>
                <span className="contact__label">Location</span>
                <span className="contact__link contact__link--static">{profile.location}</span>
              </div>
            </div>
            <div className="contact__socials reveal" style={{ '--reveal-delay': '0.3s' }}>
              {socials.map((s) => (
                <a
                  key={s.id}
                  className="contact__social"
                  href={s.href}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {s.label} <span aria-hidden="true">&#8599;</span>
                </a>
              ))}
            </div>
          </div>

          <form
            className="contact__form bracketed reveal"
            onSubmit={onSubmit}
            style={{ '--reveal-delay': '0.15s' }}
          >
            <div className="contact__form-row">
              <div className={fieldClass('name')}>
                <label htmlFor="contact-name">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  
                  autoComplete="name"
                  required
                />
              </div>
              <div className={fieldClass('email')}>
                <label htmlFor="contact-email">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className={fieldClass('subject')}>
              <label htmlFor="contact-subject">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                name="subject"
                value={form.subject}
                onChange={onChange}
                
              />
            </div>

            <div className={fieldClass('message')}>
              <label htmlFor="contact-message">
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                rows="5"
                value={form.message}
                onChange={onChange}
                
                required
              />
            </div>

            <button
              type="submit"
              className={`btn contact__submit ${status === 'sent' ? 'is-sent' : ''}`}
              disabled={status === 'sending'}
            >
              {submitLabel}
            </button>

            {status === 'error' && (
              <p className="contact__status" role="alert" ref={statusRef}>
                That didn&rsquo;t send. Please mail me directly at {profile.email}.
              </p>
            )}
            {status === 'sent' && (
              <p className="contact__status contact__status--ok" role="status" ref={statusRef}>
                Thanks, your message is on its way. I&rsquo;ll reply soon.
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
