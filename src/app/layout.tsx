import '~/styles/globals.css';

import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ThemeProvider } from '~/components/theme-provider';
import { env } from '~/env';
import { cn } from '~/lib/utils';
import { TRPCReactProvider } from '~/trpc/react';

export const metadata: Metadata = {
	appleWebApp: {
		capable: true,
		startupImage: [
			{
				url: '/web-app-manifest-512x512.png',
			},
		],
		statusBarStyle: 'black-translucent',
		title: 'Kiban',
	},
	description:
		'Kiban es un template de aplicación full-stack moderno, diseñado para ofrecer una base sólida, segura y escalable. Utiliza Next.js, tRPC, Drizzle ORM y Better Auth para acelerar el desarrollo de tus proyectos.',
	metadataBase: new URL(
		env.VERCEL_ENV === 'production'
			? 'https://kiban.codingcodax.dev'
			: 'https://kiban.localhost'
	),
	openGraph: {
		description:
			'Kiban es un template de aplicación full-stack moderno, diseñado para ofrecer una base sólida, segura y escalable. Utiliza Next.js, tRPC, Drizzle ORM y Better Auth para acelerar el desarrollo de tus proyectos.',
		images: [
			{
				alt: 'Kiban - Template Moderno para Aplicaciones Full-stack',
				height: 630,
				type: 'image/png',
				url: '/og.png',
				width: 1200,
			},
		],
		siteName: 'Kiban',
		title: 'Kiban - Template Moderno para Aplicaciones Full-stack',
		url: 'https://kiban.codingcodax.dev',
	},
	title: 'Kiban - Template Moderno para Aplicaciones Full-stack',
	twitter: {
		card: 'summary_large_image',
		creator: '@codingcodax',
		site: '@codingcodax',
	},
};

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });

const fontMono = Geist_Mono({
	subsets: ['latin'],
	variable: '--font-geist-mono',
});

export const viewport: Viewport = {
	maximumScale: 1,
	themeColor: [
		{ color: '#F8FAFC', media: '(prefers-color-scheme: light)' },
		{ color: '#0E172A', media: '(prefers-color-scheme: dark)' },
	],
	userScalable: false,
};

const RootLayout = ({ children }: Readonly<{ children: React.ReactNode }>) => (
	<html
		className={cn(
			'antialiased',
			fontMono.variable,
			'font-sans',
			geist.variable
		)}
		data-scroll-behavior='smooth'
		lang='en'
		suppressHydrationWarning
	>
		<body>
			<ThemeProvider attribute='class' defaultTheme='system' enableSystem>
				<TRPCReactProvider>{children}</TRPCReactProvider>
			</ThemeProvider>
		</body>
	</html>
);

export default RootLayout;
