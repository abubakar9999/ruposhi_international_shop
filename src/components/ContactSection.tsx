import { COMPANY, whatsappLink, whatsappNumber } from '@/lib/company';
import { ChatIcon, PinIcon } from './Icons';

/** Where Ruposhi International is and how to reach us. Main shop only. */
export function ContactSection() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div>
        <h2 id="contact-title">Visit us or send a message</h2>
        <p>Not sure which product suits you? Ask us on WhatsApp before you order.</p>
        <a className="btn btn-whatsapp btn-lg" href={whatsappLink(null)} target="_blank" rel="noopener noreferrer">
          <ChatIcon size={22} /> WhatsApp {whatsappNumber(null)}
        </a>
      </div>
      <div className="contact-place">
        <PinIcon />
        <address>
          <strong>{COMPANY.name}</strong>
          {COMPANY.address.map((line) => (
            <span key={line}>{line}</span>
          ))}
          <a href={COMPANY.mapUrl} target="_blank" rel="noopener noreferrer">
            Find Ramrail Bus Stand on Google Maps
          </a>
        </address>
      </div>
    </section>
  );
}
