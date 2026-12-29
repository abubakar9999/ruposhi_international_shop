import { cache } from 'react';
import { serverGet } from './api';
import type { StorePartner } from './store';

/** An approved entrepreneur's public shop details, loaded once per request. */
export const getStorePartner = cache((slug: string) => serverGet<StorePartner>(`/shop/partners/${encodeURIComponent(slug)}`));
