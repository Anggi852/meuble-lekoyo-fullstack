import AdminSection from '../../components/admin/AdminSection.jsx';
import Sales from './Sales';
import Analytics from './Analytics';
import Chats from './Chats';

const TABS = [
  { key: 'penjualan', label: 'Penjualan', Component: Sales },
  { key: 'analitik', label: 'Analitik', Component: Analytics },
  { key: 'chat', label: 'Topik chat', Component: Chats },
];

export default function Reports() {
  return <AdminSection label="Laporan" tabs={TABS} />;
}
