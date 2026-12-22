import { ChatIcon } from './Icons';

/**
 * Floating "Chat with us" button that opens WhatsApp.
 * Shown only when NEXT_PUBLIC_WHATSAPP_NUMBER is set (international format, e.g. 8801XXXXXXXXX).
 */
export function ChatButton() {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  if (!number) return null;
  const text = encodeURIComponent("Hi Ruposhi International, I have a question about a TIA'M product.");
  return (
    <a className="chat-fab" href={`https://wa.me/${number}?text=${text}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <ChatIcon />
      <span>Chat with us</span>
    </a>
  );
}
