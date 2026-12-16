import type { Metadata, Viewport } from 'next';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/instrument-sans/700.css';
import '@fontsource/schibsted-grotesk/400.css';
import '@fontsource/schibsted-grotesk/600.css';
import './globals.css';

export const metadata: Metadata = {
  title: "Pihu's Round 3 Prediction",
  description: 'A personal machine learning app that predicts my Round 3 score and performance category.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
