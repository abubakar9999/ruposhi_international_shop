'use client';

import Link, { useStore } from './Store';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { imageSrc } from '@/lib/api';
import { displayName, money } from '@/lib/format';
import { useProducts } from '@/lib/useProducts';
import { BagIcon, HeartIcon, SearchIcon, TruckIcon, UserIcon } from './Icons';
import { ProductMedia } from './ProductMedia';
import { useShop } from './ShopProvider';

const MAX_SUGGESTIONS = 6;

function SearchBox() {
  const router = useRouter();
  const { path } = useStore();
  const params = useSearchParams();
  const pathname = usePathname();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [focused, setFocused] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLFormElement>(null);
  const products = useProducts(wanted);

  useEffect(() => {
    if (pathname === path('/')) setQ(params.get('q') ?? '');
  }, [params, pathname, path]);

  // Close the suggestions on navigation.
  useEffect(() => {
    setFocused(false);
  }, [pathname, params]);

  const term = q.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!products || term.length < 2) return [];
    const words = term.split(/\s+/);
    return products
      .filter((p) => {
        const hay = `${p.name} ${p.name_bn} ${p.brand} ${p.category} ${p.skin_types.join(' ')}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .slice(0, MAX_SUGGESTIONS);
  }, [products, term]);

  const open = focused && term.length >= 2;

  const goSearch = () => {
    setFocused(false);
    router.push(path(term ? `/?q=${encodeURIComponent(q.trim())}#products` : '/#products'));
  };

  return (
    <form
      ref={boxRef}
      role="search"
      className="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && matches[active]) {
          setFocused(false);
          router.push(path(`/products/${matches[active].id}`));
        } else goSearch();
      }}
      onBlur={(e) => {
        if (!boxRef.current?.contains(e.relatedTarget as Node)) setFocused(false);
      }}
    >
      <SearchIcon />
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>
      <input
        id="site-search"
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(-1);
          setFocused(true);
        }}
        onFocus={() => {
          setWanted(true);
          setFocused(true);
        }}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((i) => Math.min(matches.length - 1, i + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => Math.max(-1, i - 1));
          } else if (e.key === 'Escape') {
            setFocused(false);
          }
        }}
        placeholder="Search products"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="search-suggestions"
        aria-activedescendant={active >= 0 ? `sugg-${active}` : undefined}
      />
      {open && (
        <div className="suggest" id="search-suggestions" role="listbox" aria-label="Suggestions">
          {products === null && <div className="suggest-note">Searching…</div>}
          {products !== null && matches.length === 0 && <div className="suggest-note">No products match “{q.trim()}”.</div>}
          {matches.map((p, i) => (
            <Link
              key={p.id}
              id={`sugg-${i}`}
              href={`/products/${p.id}`}
              role="option"
              aria-selected={i === active}
              className="suggest-item"
              onClick={() => setFocused(false)}
              onMouseEnter={() => setActive(i)}
            >
              <span className="suggest-thumb">
                <ProductMedia product={p} />
              </span>
              <span className="stack" style={{ minWidth: 0, flex: 1 }}>
                <strong className="ellipsis">{displayName(p.name)}</strong>
                <span className="muted" style={{ fontSize: 13 }}>
                  {p.category}
                  {!p.in_stock && ', out of stock'}
                </span>
              </span>
              <strong>{money(p.price)}</strong>
            </Link>
          ))}
          {matches.length > 0 && (
            <button type="button" className="suggest-all" onClick={goSearch}>
              See all results for “{q.trim()}”
            </button>
          )}
        </div>
      )}
    </form>
  );
}

export function Header() {
  const { cartCount, customer, ready, wishlist, openCart } = useShop();
  const { partner } = useStore();
  const firstName = customer?.full_name?.split(' ')[0];
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
      <div className="announce">
        Cash on delivery all over Bangladesh
      </div>
      <div className="shell">
        <Link href="/" className="brand" aria-label={`${partner?.shop_name ?? 'Ruposhi International'} shop home`}>
          {!partner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/logo.png" alt="Ruposhi International" width={131} height={48} />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {partner.logo && <img src={imageSrc(partner.logo)} alt="" className="partner-logo" />}
              <span className="brand-name ellipsis">{partner.shop_name}</span>
            </>
          )}
        </Link>
        <Suspense fallback={<div className="search" />}>
          <SearchBox />
        </Suspense>
        <nav className="header-actions" aria-label="Account and cart">
          <Link href="/wishlist" className="icon-btn icon-btn-count" aria-label={`Wishlist, ${wishlist.length} saved`}>
            <HeartIcon size={20} />
            {ready && wishlist.length > 0 && <span className="dot-count">{wishlist.length}</span>}
          </Link>
          {partner ? (
            <Link href="/track" className="btn btn-outline">
              <TruckIcon />
              <span>Track order</span>
            </Link>
          ) : (
            <Link href={customer ? '/account' : '/login'} className="btn btn-outline">
              <UserIcon />
              <span>{customer ? firstName || 'My account' : 'Log in'}</span>
            </Link>
          )}
          <button type="button" className="btn btn-dark" aria-label={`Open cart, ${cartCount} items`} onClick={openCart}>
            <BagIcon />
            <span>Cart</span>
            <span className="badge">{ready ? cartCount : 0}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
