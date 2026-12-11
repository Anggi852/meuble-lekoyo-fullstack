import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminSectionContext } from './sectionContext';

/**
 * Satu menu admin yang berisi beberapa halaman sebagai tab (?tab=...).
 * Tab pertama adalah bawaan; tab ditampilkan oleh PageHeader halaman yang aktif.
 */
export default function AdminSection({ label, tabs }) {
  const [params, setParams] = useSearchParams();
  const active = tabs.find((t) => t.key === params.get('tab')) || tabs[0];

  const value = useMemo(
    () => ({
      label,
      tabs,
      active: active.key,
      onSelect: (key) => setParams(key === tabs[0].key ? {} : { tab: key }, { replace: true }),
    }),
    [label, tabs, active.key, setParams],
  );

  const Page = active.Component;
  return (
    <AdminSectionContext.Provider value={value}>
      <Page key={active.key} />
    </AdminSectionContext.Provider>
  );
}
