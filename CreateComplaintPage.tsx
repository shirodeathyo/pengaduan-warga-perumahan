import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, ImagePlus, X, Send, Megaphone } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Category } from '@/lib/types';

interface Props {
  onDone: (message: string) => void;
}

export default function CreateComplaintPage({ onDone }: Props) {
  const { profile, session } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => {
      if (data) setCategories(data as Category[]);
    });
  }, []);

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
      setErrors((er) => ({ ...er, file: 'Format foto harus JPG, PNG, atau WebP.' }));
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setErrors((er) => ({ ...er, file: 'Ukuran foto maksimal 5 MB.' }));
      return;
    }
    setErrors((er) => ({ ...er, file: undefined }));
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function removeFile() {
    setFile(null);
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Judul pengaduan wajib diisi.';
    else if (title.trim().length < 5) e.title = 'Judul minimal 5 karakter.';
    if (!categoryId) e.category = 'Pilih kategori pengaduan.';
    if (!location.trim()) e.location = 'Lokasi pengaduan wajib diisi.';
    if (!description.trim()) e.description = 'Deskripsi pengaduan wajib diisi.';
    else if (description.trim().length < 10) e.description = 'Deskripsi minimal 10 karakter.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate() || !session?.user) return;

    setSubmitting(true);
    setUploadPct(0);
    try {
      let photoUrl: string | null = null;

      if (file) {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
        const path = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('complaint-photos')
          .upload(path, file, { contentType: file.type });
        if (upErr) throw new Error('Gagal mengunggah foto: ' + upErr.message);
        const { data: pub } = supabase.storage.from('complaint-photos').getPublicUrl(path);
        photoUrl = pub.publicUrl;
      }

      const { error: insErr } = await supabase.from('complaints').insert({
        title: title.trim(),
        category_id: categoryId,
        location: location.trim(),
        description: description.trim(),
        photo_url: photoUrl,
      });

      if (insErr) throw new Error('Gagal membuat pengaduan: ' + insErr.message);

      onDone('Pengaduan berhasil dibuat! Nomor tiket telah diterbitkan otomatis.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan. Coba lagi.');
      setSubmitting(false);
    }
  }

  const inputClass = (hasError?: string) =>
    `w-full px-4 py-2.5 rounded-xl border outline-none text-sm transition bg-white ${
      hasError
        ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-100'
        : 'border-gray-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
    }`;

  return (
    <div className="page-enter max-w-3xl">
      <div className="mb-6">
        <h1 className="font-heading text-xl font-semibold text-navy-950">Buat Pengaduan</h1>
        <p className="text-sm text-gray-400 mt-1">
          Sampaikan keluhan Anda. Nomor tiket akan diterbitkan otomatis setelah pengaduan dibuat.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5" noValidate>
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-navy-900 mb-1.5">
            Judul Pengaduan <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Jalan depan rumah berlubang"
            className={inputClass(errors.title)}
          />
          {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-navy-900 mb-1.5">
              Kategori <span className="text-red-500">*</span>
            </label>
            <select
              id="category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={inputClass(errors.category)}
            >
              <option value="">Pilih kategori...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-xs text-red-500">{errors.category}</p>}
          </div>

          <div>
            <label htmlFor="location" className="block text-sm font-medium text-navy-900 mb-1.5">
              Lokasi (Blok / No. Rumah) <span className="text-red-500">*</span>
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={`Contoh: ${profile?.address || 'Blok C2 No. 15'}`}
              className={inputClass(errors.location)}
            />
            {errors.location && <p className="mt-1 text-xs text-red-500">{errors.location}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-navy-900 mb-1.5">
            Deskripsi <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan kondisi, sejak kapan terjadi, dan dampaknya..."
            className={`${inputClass(errors.description)} resize-y`}
          />
          {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-navy-900 mb-1.5">
            Foto Bukti Pendukung <span className="text-gray-400 font-normal">(opsional)</span>
          </label>
          {preview ? (
            <div className="relative rounded-xl overflow-hidden border border-gray-200 w-fit">
              <img src={preview} alt="Pratinjau foto bukti" className="max-h-48" />
              <button
                type="button"
                onClick={removeFile}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 text-navy-950 hover:bg-white shadow"
                aria-label="Hapus foto"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-gray-200 rounded-xl py-8 flex flex-col items-center text-gray-400 hover:border-sky-300 hover:text-sky-600 transition-colors"
            >
              <ImagePlus size={24} />
              <span className="mt-2 text-sm">Klik untuk memilih foto (maks. 5 MB)</span>
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFileChange} />
          {errors.file && <p className="mt-1 text-xs text-red-500">{errors.file}</p>}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium px-6 py-2.5 rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            {submitting
              ? uploadPct > 0 && uploadPct < 100
                ? `Mengunggah foto ${uploadPct}%`
                : 'Mengirim...'
              : 'Kirim Pengaduan'}
          </button>
        </div>
      </form>

      {categories.length === 0 && (
        <div className="mt-4 flex items-center gap-2 text-xs text-gray-400 justify-center">
          <Megaphone size={14} /> Kategori sedang dimuat...
        </div>
      )}
    </div>
  );
}
