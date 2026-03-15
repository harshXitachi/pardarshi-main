import type { Metadata } from 'next';
import { Inter, Inter_Tight, JetBrains_Mono, Tiro_Devanagari_Hindi, Playfair_Display } from 'next/font/google';
import './globals.css';
import SmoothScroll from '@/components/landing/SmoothScroll';
import WelcomePopup from '@/components/WelcomePopup';
import { ThemeProvider } from './components/ThemeProvider';
import { AuthProvider } from './context/AuthContext';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const interTight = Inter_Tight({
  subsets: ['latin'],
  variable: '--font-heading',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  style: ['normal', 'italic'],
});

const tiroDevanagari = Tiro_Devanagari_Hindi({
  weight: '400',
  subsets: ['devanagari'],
  variable: '--font-hindi',
});

export const metadata: Metadata = {
  title: 'Pardarshi | Government Transparency Automated',
  description: 'File RTI requests in seconds. Track government responses. Expose the truth.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable} ${jetbrainsMono.variable} ${tiroDevanagari.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased text-[#0A0A0A] bg-[#EBE8E2] transition-colors duration-700" suppressHydrationWarning>
        <AuthProvider>
          <ThemeProvider>
            <SmoothScroll>
              <WelcomePopup />
              {children}
            </SmoothScroll>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
