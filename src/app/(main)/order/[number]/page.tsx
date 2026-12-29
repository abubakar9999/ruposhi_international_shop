'use client';

import Link, { useStore } from '@/components/Store';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { CheckCircle } from '@/components/Icons';
import { useShop } from '@/components/ShopProvider';
import { StatusTimeline } from '@/components/StatusTimeline';
import { api, type ShopOrder } from '@/lib/api';
import { LAST_ORDER_KEY, PAYMENT_LABEL, STATUS_LABEL, deliveryDaysLabel, deliveryWindow, displayName, money, shortDate } from '@/lib/format';
import { TruckIcon } from '@/components/Icons';

function OrderView() {
  const { number } = useParams<{ number: string }>();
  const params = useSearchParams();
  const { partner } = useStore();
  const justPlaced = params.get('placed') === '1';
  const { customer, authChecked, toast } = useShop();
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    const orderNumber = decodeURIComponent(number);
    let saved: ShopOrder | null = null;
    try {
      const raw = window.sessionStorage.getItem(LAST_ORDER_KEY);
      saved = raw ? (JSON.parse(raw) as ShopOrder) : null;
      if (saved && saved.order_number !== orderNumber) saved = null;
    } catch {
      saved = null;
    }
    if (saved) setOrder(saved);

    const phone = params.get('phone') || saved?.phone || '';
    try {
      // Live status: from the account when signed in, else by order number + phone.
      const live = customer
        ? await api<ShopOrder>(`/shop/me/orders/${encodeURIComponent(orderNumber)}`).catch(() =>
            phone ? api<ShopOrder>(`/shop/orders/track?number=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`, { auth: false }) : Promise.reject(new Error('Order not found.'))
          )
        : phone
          ? await api<ShopOrder>(`/shop/orders/track?number=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`, { auth: false })
          : null;
      if (live) setOrder(live);
      else if (!saved) setError('Enter your order number and mobile number to see this order.');
    } catch (err) {
      if (!saved) setError((err as Error).message);
    }
  }, [number, params, customer]);

  useEffect(() => {
    if (authChecked) void load();
  }, [authChecked, load]);

  const cancel = async () => {
    if (!order || !window.confirm(`Cancel order ${order.order_number}?`)) return;
    setCancelling(true);
    try {
      const updated = await api<ShopOrder>(`/shop/me/orders/${encodeURIComponent(order.order_number)}/cancel`, { method: 'POST' });
      setOrder(updated);
      toast('Your order was cancelled');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  if (error) {
    return (
      <div className="card empty" style={{ maxWidth: 560, margin: '0 auto' }}>
        <p style={{ margin: '0 0 16px', fontWeight: 700 }}>{error}</p>
        <Link href="/track" className="btn btn-primary">
          Track an order
        </Link>
      </div>
    );
  }
  if (!order) return <div className="skeleton" style={{ height: 360, maxWidth: 720, margin: '0 auto' }} />;

  const mine = Boolean(customer && order);
  return (
    <div className="stack" style={{ maxWidth: 720, margin: '0 auto', gap: 20 }}>
      {justPlaced && order.status !== 'cancelled' ? (
        <div className="card stack" style={{ alignItems: 'center', textAlign: 'center', gap: 8, padding: 32 }}>
          <CheckCircle />
          <h1 style={{ margin: '8px 0 0', fontSize: 30 }}>Thank you, your order is placed</h1>
          <p style={{ margin: 0, color: 'var(--ink-2)' }}>
            Order <strong>{order.order_number}</strong> · {money(order.total)} · {PAYMENT_LABEL[order.payment_method] ?? order.payment_method}
          </p>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            We will call {order.phone} to confirm it. Keep your order number to track it.
          </p>
          <div className="eta-box" style={{ marginTop: 8 }}>
            <TruckIcon />
            <span>
              Expected delivery <strong>{deliveryWindow(order.area, order.created_at)}</strong>
            </span>
          </div>
        </div>
      ) : (
        <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28 }}>Order {order.order_number}</h1>
            <p className="muted" style={{ margin: '4px 0 0' }}>Placed {shortDate(order.created_at)}</p>
          </div>
          <span className={`pill pill-${order.status}`}>{STATUS_LABEL[order.status]}</span>
        </div>
      )}

      <section className="card" aria-labelledby="status-title">
        <h2 id="status-title">Order status</h2>
        {!justPlaced && !['delivered', 'cancelled', 'returned'].includes(order.status) && (
          <div className="eta-box" style={{ marginBottom: 14 }}>
            <TruckIcon />
            <span>
              Expected delivery <strong>{deliveryWindow(order.area, order.created_at)}</strong>
              <span className="muted"> ({order.area === 'dhaka' ? 'inside Dhaka' : 'outside Dhaka'}, {deliveryDaysLabel(order.area)})</span>
            </span>
          </div>
        )}
        <StatusTimeline status={order.status} />
        {mine && order.status === 'placed' && (
          <button type="button" className="btn btn-outline btn-sm" onClick={cancel} disabled={cancelling} style={{ marginTop: 8 }}>
            {cancelling ? 'Cancelling…' : 'Cancel order'}
          </button>
        )}
      </section>

      <section className="card stack" style={{ gap: 10 }} aria-labelledby="items-title">
        <h2 id="items-title" style={{ margin: 0 }}>
          Items
        </h2>
        {order.items.map((it) => (
          <div className="sum-row" key={it.product_id} style={{ fontSize: 14 }}>
            <span>
              {it.qty} × {displayName(it.product_name)}
            </span>
            <strong>{money(it.line_total)}</strong>
          </div>
        ))}
        <hr className="divider" />
        <div className="sum-row">
          <span className="muted">Subtotal</span>
          <span>{money(order.subtotal)}</span>
        </div>
        <div className="sum-row">
          <span className="muted">Delivery ({order.area === 'dhaka' ? 'inside Dhaka' : 'outside Dhaka'})</span>
          <span>{order.delivery_charge === 0 ? 'Free' : money(order.delivery_charge)}</span>
        </div>
        <div className="sum-row sum-total">
          <span>Total</span>
          <span>{money(order.total)}</span>
        </div>
        <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>
          Delivering to {order.customer_name}, {order.address_line}
        </p>
      </section>

      {authChecked && !customer && !partner && order.status !== 'cancelled' && (
        <section className="guest-note" style={{ borderRadius: 24, padding: 24 }}>
          <div style={{ flex: '1 1 320px' }}>
            <strong style={{ fontSize: 17 }}>Optional: save your details for next time</strong>
            <p style={{ margin: '4px 0 0', color: 'var(--ink-2)', fontSize: 14 }}>
              Create a profile with {order.phone} to see this order in your account, keep your address and reorder in one tap.
            </p>
          </div>
          <Link href={`/login?phone=${encodeURIComponent(order.phone)}&next=/account`} className="btn btn-outline">
            Create a profile
          </Link>
        </section>
      )}

      <div className="row" style={{ gap: 12, justifyContent: 'center' }}>
        {customer && (
          <Link href="/account" className="btn btn-dark">
            See all my orders
          </Link>
        )}
        <Link href="/" className="btn btn-outline">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: 360 }} />}>
      <OrderView />
    </Suspense>
  );
}
