import { useEffect, useState, type FormEvent } from 'react';
import { Tags, Loader2, Plus, Pencil, Trash2 } from 'lucide-react';
import Modal from '@/components/Modal';
import { Spinner, EmptyState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Category } from '@/lib/types';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('categories').select('*').order('name');
    setCategories((data as Category[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setName('');
    setDescription('');
    setError('');
    setModalOpen(true);
  }

  function openEdit(c: Category) {
    setEditing(c);
    setName(c.name);
    setDescription(c.description);
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama kategori wajib diisi.');
      return;
    }
    setSaving(true);
    const { error: err } = editing
      ? await supabase.from('categories').update({ name: name.trim(), description: description.trim() }).eq('id', editing.id)
      : await supabase.from('categories').insert({ name: name.trim(), description: description.trim() });
    setSaving(false);

    if (err) {
      setError(err.message.includes('duplicate') ? 'Kategori dengan nama itu sudah ada.' : err.message);
      return;
    }
    setModalOpen(false);
    showToast('success', editing ? 'Kategori berhasil diperbarui.' : 'Kategori berhasil ditambahkan.');
    load();
  }

  async function handleDelete() {
    if (!deleting) return;
    setSaving(true);
    const { error: err } = await supabase.from('categories').delete().eq('id', deleting.id);
    setSaving(false);
    if (err) {
      showToast('error', 'Gagal menghapus kategori. Pastikan tidak ada pengaduan yang menggunakannya.');
      return;
    }
    setDeleting(null);
    showToast('success', 'Kategori berhasil dihapus.');
    load();
  }

  return (
    <div className="page-enter max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-semibold text-navy-950">Kategori Pengaduan</h1>
          <p className="text-sm text-gray-400 mt-1">Kelola daftar kategori pengaduan.</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus size={16} /> Tambah Kategori
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <Spinner />
        ) : categories.length === 0 ? (
          <EmptyState
            icon={<Tags size={26} />}
            title="Belum ada kategori"
            description="Tambahkan kategori agar warga dapat mengelompokkan pengaduan mereka."
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Nama Kategori</th>
                <th className="px-6 py-3.5 text-xs font-medium uppercase tracking-wide text-gray-400">Deskripsi</th>
                <th className="px-6 py-3.5 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-6 py-4 font-medium text-navy-950">{c.name}</td>
                  <td className="px-6 py-4 text-gray-500">{c.description || '-'}</td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openEdit(c)}
                        className="p-2 rounded-lg text-gray-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                        aria-label={`Edit ${c.name}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => setDeleting(c)}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        aria-label={`Hapus ${c.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Kategori' : 'Tambah Kategori'}>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>}
          <div>
            <label htmlFor="catName" className="block text-sm font-medium text-navy-900 mb-1.5">
              Nama Kategori <span className="text-red-500">*</span>
            </label>
            <input
              id="catName"
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="Contoh: Infrastruktur dan Jalan"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm"
            />
          </div>
          <div>
            <label htmlFor="catDesc" className="block text-sm font-medium text-navy-900 mb-1.5">
              Deskripsi <span className="text-gray-400 font-normal">(opsional)</span>
            </label>
            <textarea
              id="catDesc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan cakupan kategori ini..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none text-sm resize-y"
            />
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Hapus Kategori">
        <p className="text-sm text-gray-500 leading-relaxed">
          Yakin ingin menghapus kategori <span className="font-medium text-navy-950">{deleting?.name}</span>?
          Kategori hanya dapat dihapus jika belum dipakai oleh pengaduan mana pun.
        </p>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={() => setDeleting(null)} className="px-4 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors">
            Batal
          </button>
          <button
            onClick={handleDelete}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            Hapus
          </button>
        </div>
      </Modal>
    </div>
  );
}
