import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import Modal from './Modal';
import PhotoUploader from './admin/PhotoUploader';

const CREATE_NEW_SENTINEL = '__CREATE_NEW__';

function formatCategoryName(raw, existingOptions = []) {
  const collapsed = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  const match = existingOptions.find((o) => o.toLowerCase() === collapsed.toLowerCase());
  if (match) return match;
  // Jika semua huruf kecil (mis. "jam dinding"), otomatis rapikan jadi "Jam Dinding"
  if (collapsed === collapsed.toLowerCase()) {
    return collapsed.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
  }
  return collapsed;
}

// Formulir tambah/ubah data yang dipakai di Dashboard Owner.
// fields: [{ name, label, type: 'text'|'number'|'textarea'|'select'|'creatable-select'|'checkbox'|'photos', required, options, hint, placeholder, max }]
export default function FormModal({ title, fields, initial, onSubmit, onClose }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [customMode, setCustomMode] = useState({});

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const enterCustomMode = (name) => {
    setCustomMode((m) => ({ ...m, [name]: true }));
    set(name, '');
  };

  const exitCustomMode = (name, options = []) => {
    setCustomMode((m) => ({ ...m, [name]: false }));
    set(name, options[0] || '');
  };

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    fields.forEach((f) => {
      const v = values[f.name];
      if (f.type === 'photos') {
        if (f.required && (!Array.isArray(v) || v.length === 0)) {
          next[f.name] = 'Unggah minimal 1 foto produk';
        }
      } else if (f.type === 'creatable-select') {
        const cleanVal = String(v ?? '').replace(/\s+/g, ' ').trim();
        if (f.required && !cleanVal) {
          next[f.name] = `${f.label} wajib diisi`;
        } else if (cleanVal && cleanVal.length < 2) {
          next[f.name] = `${f.label} minimal 2 huruf`;
        } else if (cleanVal.length > 60) {
          next[f.name] = `${f.label} maksimal 60 huruf`;
        }
      } else if (f.required && (v === undefined || v === null || String(v).trim() === '')) {
        next[f.name] = `${f.label} wajib diisi`;
      } else if (f.type === 'number' && v !== '' && Number(v) <= 0) {
        next[f.name] = `${f.label} harus lebih dari 0`;
      }
    });
    setErrors(next);
    if (Object.keys(next).length) return;

    const clean = { ...values };
    fields.forEach((f) => {
      if (f.type === 'number') {
        clean[f.name] = Number(clean[f.name]);
      } else if (f.type === 'creatable-select') {
        clean[f.name] = formatCategoryName(clean[f.name], f.options || []);
      } else if (typeof clean[f.name] === 'string') {
        clean[f.name] = clean[f.name].trim();
      }
    });
    onSubmit(clean);
  };

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {fields.map((f) => {
          const isCustom = Boolean(customMode[f.name]);
          const opts = Array.isArray(f.options) ? f.options : [];
          const currentVal = values[f.name] ?? '';
          const selectOpts =
            currentVal && !opts.includes(currentVal) ? [currentVal, ...opts] : opts;
          const duplicateMatch =
            isCustom && currentVal.trim()
              ? opts.find((o) => o.toLowerCase() === currentVal.replace(/\s+/g, ' ').trim().toLowerCase())
              : null;

          return (
            <div key={f.name}>
              {f.type === 'checkbox' ? (
                <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-cream p-3.5">
                  <input
                    type="checkbox"
                    checked={!!values[f.name]}
                    onChange={(e) => set(f.name, e.target.checked)}
                    className="h-5 w-5 accent-teak"
                  />
                  <span className="text-[15px] font-medium">{f.label}</span>
                </label>
              ) : f.type === 'photos' ? (
                <>
                  <p className="mb-2 text-[15px] font-semibold text-espresso">
                    {f.label}
                    {f.required && <span className="text-red-600"> *</span>}
                  </p>
                  <PhotoUploader
                    value={values[f.name] || []}
                    onChange={(nextList) => set(f.name, nextList)}
                    max={f.max || 4}
                  />
                  {f.hint && <p className="mt-1.5 text-xs text-muted">{f.hint}</p>}
                </>
              ) : f.type === 'creatable-select' ? (
                <>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor={`f-${f.name}`} className="text-[15px] font-medium">
                      {f.label}
                      {f.required && <span className="text-red-600"> *</span>}
                    </label>
                    {isCustom ? (
                      <button
                        type="button"
                        onClick={() => exitCustomMode(f.name, opts)}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-0.5 text-xs font-semibold text-bark transition hover:border-gold hover:text-espresso"
                      >
                        <ArrowLeft size={12} /> Pilih dari daftar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => enterCustomMode(f.name)}
                        className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-sand/70 px-2.5 py-0.5 text-xs font-bold text-teak transition hover:bg-espresso hover:text-gold-light"
                      >
                        <Plus size={12} /> Kategori baru
                      </button>
                    )}
                  </div>

                  {isCustom ? (
                    <>
                      <input
                        id={`f-${f.name}`}
                        type="text"
                        autoFocus
                        value={currentVal}
                        onChange={(e) => set(f.name, e.target.value)}
                        placeholder={f.placeholder || 'Ketik nama kategori baru (mis. Jam)'}
                        className="field"
                      />
                      {duplicateMatch ? (
                        <p className="mt-1.5 text-xs font-semibold text-amber-800">
                          Kategori &ldquo;{duplicateMatch}&rdquo; sudah ada — otomatis memakai &ldquo;{duplicateMatch}&rdquo; agar tidak ganda.
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs text-muted">
                          Setelah produk disimpan, kategori baru ini otomatis masuk ke dropdown untuk produk berikutnya.
                        </p>
                      )}
                    </>
                  ) : (
                    <select
                      id={`f-${f.name}`}
                      value={currentVal}
                      onChange={(e) => {
                        if (e.target.value === CREATE_NEW_SENTINEL) {
                          enterCustomMode(f.name);
                        } else {
                          set(f.name, e.target.value);
                        }
                      }}
                      className="field"
                    >
                      {selectOpts.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                      <option value={CREATE_NEW_SENTINEL}>+ Tambah kategori baru...</option>
                    </select>
                  )}
                  {f.hint && !isCustom && <p className="mt-1.5 text-xs text-muted">{f.hint}</p>}
                </>
              ) : (
                <>
                  <label htmlFor={`f-${f.name}`} className="mb-1.5 block text-[15px] font-medium">
                    {f.label}
                    {f.required && <span className="text-red-600"> *</span>}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      id={`f-${f.name}`}
                      rows={4}
                      value={currentVal}
                      onChange={(e) => set(f.name, e.target.value)}
                      placeholder={f.placeholder}
                      className="field"
                    />
                  ) : f.type === 'select' ? (
                    <select
                      id={`f-${f.name}`}
                      value={currentVal}
                      onChange={(e) => set(f.name, e.target.value)}
                      className="field"
                    >
                      {opts.map((o) => {
                        const val = typeof o === 'object' ? o.value : o;
                        const lbl = typeof o === 'object' ? o.label : o;
                        return (
                          <option key={val} value={val}>
                            {lbl}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      id={`f-${f.name}`}
                      type={f.type || 'text'}
                      min={f.type === 'number' ? 1 : undefined}
                      value={currentVal}
                      onChange={(e) => set(f.name, e.target.value)}
                      placeholder={f.placeholder}
                      className="field"
                    />
                  )}
                  {f.hint && <p className="mt-1.5 text-sm text-muted">{f.hint}</p>}
                </>
              )}
              {errors[f.name] && (
                <p className="mt-1.5 text-sm font-medium text-red-600" role="alert">
                  {errors[f.name]}
                </p>
              )}
            </div>
          );
        })}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-outline">
            Batal
          </button>
          <button type="submit" className="btn-primary">
            Simpan
          </button>
        </div>
      </form>
    </Modal>
  );
}