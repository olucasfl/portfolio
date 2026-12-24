import { useState } from 'react';
import { contact } from '../content';
import { useI18n } from '../i18n';

export default function Contact() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      location.href = `mailto:${contact.email}`;
    }
  };
  return (
    <section id="contato" className="section contact">
      <div className="wrap">
        <h2 data-title>{t(['Vamos', 'Let’s'])} <em>{t(['conversar?', 'talk?'])}</em></h2>
        <p data-rise>{t(['Me chame por e-mail, LinkedIn ou GitHub.', 'Reach me by email, LinkedIn or GitHub.'])}</p>
        <a className="mail" href={`mailto:${contact.email}`}>{contact.email}</a>
        <div className="actions">
          <button type="button" className="btn primary" onClick={copy} data-magnet aria-live="polite">{copied ? t(['E-mail copiado', 'Email copied']) : t(['Copiar e-mail', 'Copy email'])}</button>
          <a className="btn" href={contact.linkedin} target="_blank" rel="noreferrer" data-magnet>LinkedIn</a>
          <a className="btn" href={contact.github} target="_blank" rel="noreferrer" data-magnet>GitHub</a>
        </div>
      </div>
      <footer className="wrap">
        <span>© {new Date().getFullYear()} Lucas Farias</span>
        <a href="#inicio">{t(['Voltar ao início', 'Back to top'])}</a>
      </footer>
    </section>
  );
}
