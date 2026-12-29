import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="shell page">
      <div className="card empty" style={{ maxWidth: 560, margin: '40px auto' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>We could not find that page</h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>The link may be old, or this shop or product is no longer available.</p>
        <Link href="/" className="btn btn-primary">
          Go to Ruposhi International
        </Link>
      </div>
    </main>
  );
}
