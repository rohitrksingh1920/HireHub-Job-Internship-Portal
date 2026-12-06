import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../components/useFetch';
import Icon from '../components/Icon';
import { Empty, ErrorBox, PageHeader, Spinner } from '../components/ui';

export default function Notifications() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/notifications');
  const act = async (fn) => { try { await fn(); reload(); } catch (e) { toast.error(e.message); } };
  return (
    <>
      <PageHeader title="Notifications" subtitle={data ? `${data.unread} unread` : ''} action={data?.unread > 0 && <button className="btn-outline" onClick={() => act(() => api.patch('/notifications/read-all'))}>Mark all read</button>} />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.notifications.length === 0 ? <Empty icon="bell" title="You are all caught up">Status updates and new applicants will appear here.</Empty> : (
        <ul className="card divide-y divide-ink-100">
          {data.notifications.map((n) => (
            <li key={n._id} className={`flex items-start gap-3 p-4 ${n.readAt ? '' : 'bg-brand-50/50'}`}>
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.readAt ? 'bg-ink-200' : 'bg-brand-600'}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{n.message}</p>
                <p className="mt-0.5 text-xs text-ink-500">{new Date(n.createdAt).toLocaleString()}{n.link && <> · <Link to={n.link} onClick={() => !n.readAt && api.patch(`/notifications/${n._id}/read`).catch(() => {})} className="font-bold text-brand-600">Open</Link></>}</p>
              </div>
              {!n.readAt && <button className="text-xs font-bold text-brand-600" onClick={() => act(() => api.patch(`/notifications/${n._id}/read`))}>Mark read</button>}
              <button className="text-ink-400 hover:text-red-600" aria-label="Delete notification" onClick={() => act(() => api.del(`/notifications/${n._id}`))}><Icon name="trash" className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
