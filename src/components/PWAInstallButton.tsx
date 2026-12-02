import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Pasang dashboard sebagai aplikasi"
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#A92238] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#8E1A2D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Pasang Aplikasi</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0C11]/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E7DCD9] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] text-[#9E1C35] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="pwa-guide-title" className="text-base font-bold text-[#1F1518]">
                    Pasang Estate Administrasi (PWA)
                  </h2>
                  <p className="text-xs text-[#6B5A5F]">Akses layar penuh &amp; dukungan mode offline</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="p-1.5 rounded-lg text-[#6B5A5F] hover:bg-[#F5EFED] hover:text-[#1F1518] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#3F2E33] list-decimal list-inside">
                <li>
                  Ketuk tombol <strong className="inline-flex items-center gap-1 text-[#9E1C35]"><Share className="w-3.5 h-3.5" /> Bagikan (Share)</strong> pada bilah bawah Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                </li>
                <li>
                  Ketuk <strong>Tambah</strong> untuk menjalankan Estate Administrasi seperti aplikasi native.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#3F2E33] list-decimal list-inside">
                <li>
                  Buka menu browser (ikon <strong>⋮</strong> di Chrome/Edge) atau klik ikon instalasi di bilah alamat.
                </li>
                <li>
                  Pilih <strong>Pasang Aplikasi (Install Estate Administrasi)</strong> atau <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Aplikasi akan tampil mandiri tanpa bilah browser dan menyimpan cache aset agar tetap cepat di area kebun.
                </li>
              </ol>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 rounded-lg bg-[#231118] text-white text-xs font-semibold hover:bg-[#3A1D29] transition-colors cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
