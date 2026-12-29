import { deliveryDaysLabel } from '@/lib/format';
import { BagIcon, CashIcon, TruckIcon, UserIcon } from './Icons';

/** The four things shoppers want to know before they order. */
export function Promises() {
  return (
    <ul className="promises" aria-label="How ordering works">
      <li>
        <TruckIcon size={22} />
        <span>
          <strong>{deliveryDaysLabel('dhaka')} in Dhaka</strong> {deliveryDaysLabel('outside')} outside Dhaka
        </span>
      </li>
      <li>
        <CashIcon size={22} />
        <span>
          <strong>Cash on delivery</strong> Pay when it arrives
        </span>
      </li>
      <li>
        <UserIcon size={22} />
        <span>
          <strong>No account needed</strong> Name, phone and address
        </span>
      </li>
      <li>
        <BagIcon size={22} />
        <span>
          <strong>In-date stock</strong> Expiry dates are tracked
        </span>
      </li>
    </ul>
  );
}
