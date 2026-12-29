import type { ShopConfig } from '@/lib/api';
import { deliveryDaysLabel, money } from '@/lib/format';

/** Answers to the questions shoppers ask before ordering, built from the live shop settings. */
export function Faq({ config }: { config: ShopConfig | null }) {
  const fee = (n?: number) => (n === undefined ? null : n === 0 ? 'free' : money(n));
  const dhaka = fee(config?.delivery_dhaka);
  const outside = fee(config?.delivery_outside);
  const freeAbove = config?.free_delivery_above ?? 0;

  const items: { q: string; a: string }[] = [
    {
      q: 'How long does delivery take?',
      a: `Inside Dhaka ${deliveryDaysLabel('dhaka')}, outside Dhaka ${deliveryDaysLabel('outside')} after you order. We call you to confirm before we ship.`,
    },
    {
      q: 'How much is the delivery charge?',
      a:
        dhaka && outside
          ? `Inside Dhaka ${dhaka}, outside Dhaka ${outside}.${freeAbove > 0 ? ` Free delivery on orders over ${money(freeAbove)}.` : ''} You see the exact charge at checkout before you place the order.`
          : 'It depends on your area, and you see the exact charge at checkout before you place the order.',
    },
    { q: 'How do I pay?', a: 'Cash on delivery. You pay the rider when your parcel arrives, nothing is paid online.' },
    {
      q: 'Do I need an account to order?',
      a: 'No. Just add products to your cart and enter your name, mobile number and delivery address. With an account, your cart, wishlist, addresses and order history are there every time you log in.',
    },
    {
      q: 'Are the products genuine?',
      a: "Yes. Ruposhi International is the official TIA'M distributor in Bangladesh, and we track the batch and expiry date of everything we sell.",
    },
    { q: 'How do I track my order?', a: 'Use “Track an order” with your order number and mobile number, or see it in your account if you are logged in.' },
  ];

  return (
    <section aria-labelledby="faq-title" className="faq">
      <div className="section-head">
        <h2 id="faq-title">Questions and answers</h2>
      </div>
      <div className="faq-list">
        {items.map((it) => (
          <details key={it.q}>
            <summary>{it.q}</summary>
            <p>{it.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
