import type { Metadata } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { NotificationProvider } from '@/context/NotificationContext';
import Navbar from '@/components/Navbar';
import CartDrawer from '@/components/CartDrawer';
import NotificationToast from '@/components/NotificationToast';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'India Mart USA | Authentic Halal Indian Kitchen & Pickup',
  description:
    'Order fresh Halal Indian curries, Tandoor kebabs, Royal Dum Biryani, and Street Chaat for fast pickup at India Mart USA.',
  icons: {
    icon: '/images/india-mart-logo.png',
    shortcut: '/images/india-mart-logo.png',
    apple: '/images/india-mart-logo.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased bg-[#FBFBFD] text-[#1D1D1F] selection:bg-amber-500/20 selection:text-[#1D1D1F]">
        <AuthProvider>
          <CartProvider>
            <NotificationProvider>
              <Navbar />
              <main className="flex-1 w-full pb-16 sm:pb-20">{children}</main>
              <Footer />
              <CartDrawer />
              <NotificationToast />
            </NotificationProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
