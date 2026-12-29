import type { OrderStatus } from '@/lib/api';
import { STATUS_STEPS } from '@/lib/format';

export function StatusTimeline({ status }: { status: OrderStatus }) {
  if (status === 'cancelled') {
    return <p className="alert alert-error" style={{ margin: 0 }}>This order was cancelled. Nothing will be delivered or charged.</p>;
  }
  if (status === 'returned') {
    return <p className="alert alert-error" style={{ margin: 0 }}>This order was returned to us.</p>;
  }
  const reached = STATUS_STEPS.findIndex((s) => s.id === status);
  return (
    <ol className="timeline">
      {STATUS_STEPS.map((s, i) => {
        const on = i <= reached;
        return (
          <li key={s.id} aria-current={i === reached ? 'step' : undefined}>
            <div className="rail" aria-hidden="true">
              <span className={`dot${on ? ' on' : ''}`} />
              <span className={`bar${i < reached ? ' on' : ''}`} />
            </div>
            <div className={`txt${on ? '' : ' off'}`}>
              <strong>
                {s.label}
                {i === reached && <span className="sr-only"> (current status)</span>}
              </strong>
              <span className="muted" style={{ fontSize: 13 }}>
                {s.sub}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
