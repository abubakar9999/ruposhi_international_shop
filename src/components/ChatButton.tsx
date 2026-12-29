'use client';

import { whatsappLink } from '@/lib/company';
import { ChatIcon } from './Icons';
import { useStore } from './Store';

/** Floating button that opens WhatsApp. An entrepreneur's shop uses their own number. */
export function ChatButton() {
  const { partner } = useStore();
  const href = whatsappLink(partner);
  if (!href) return null;
  return (
    <a className="chat-fab" href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <ChatIcon />
      <span>Chat with us</span>
    </a>
  );
}
