import AdminSection from '../../components/admin/AdminSection.jsx';
import Faqs from './Faqs';
import Testimonials from './Testimonials';

const TABS = [
  { key: 'faq', label: 'FAQ', Component: Faqs },
  { key: 'testimoni', label: 'Testimoni', Component: Testimonials },
];

export default function Content() {
  return <AdminSection label="Konten Website" tabs={TABS} />;
}
