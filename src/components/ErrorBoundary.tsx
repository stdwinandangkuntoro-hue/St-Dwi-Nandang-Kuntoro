import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tak terduga pada aplikasi.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Estate Administrasi ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6F5] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E7DCD9] rounded-2xl p-6 shadow-sm">
            <h1 className="text-lg font-bold text-[#4E1120]">Kendala Sinkronisasi Sistem</h1>
            <p className="mt-2 text-sm text-[#5C494E] leading-relaxed">
              Aplikasi mendeteksi gangguan saat memuat atau menyimpan data. Anda dapat memuat ulang halaman untuk melanjutkan sesi operasional.
            </p>
            <div className="mt-4 p-3 rounded-xl bg-[#FAF4F2] border border-[#F0DFDB] text-xs font-data text-[#7F1429] break-all">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2.5 rounded-xl bg-[#9E1C35] text-white text-sm font-semibold hover:bg-[#82152A] transition-colors"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
