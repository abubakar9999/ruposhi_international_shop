import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="card empty" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>We could not find that page</h1>
      <p className="muted" style={{ margin: '0 0 20px' }}>The link may be old, or the product is no longer in the shop.</p>
      <Link href="/" className="btn btn-primary">
        Go to the shop
      </Link>
    </div>
  );
}
