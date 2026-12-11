import './escala.css';

export const metadata = {
  title: 'Escala · Mercado MM',
  robots: { index: false, follow: false },
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#072453' };

export default function EscalaLayout({ children }) {
  return <div className="esc">{children}</div>;
}
