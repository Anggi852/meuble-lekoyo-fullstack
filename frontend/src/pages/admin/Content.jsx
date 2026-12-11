import AdminSection from '../../components/admin/AdminSection.jsx';
import Faqs from './Faqs';
import Testimonials from './Testimonials';

const TABS = [
  { key: 'ulasan', label: 'Ulasan pelanggan', Component: Testimonials },
  { key: 'faq', label: 'FAQ', Component: Faqs },
];

export default function Content() {
  return <AdminSection label="Ulasan & FAQ" tabs={TABS} />;
}
