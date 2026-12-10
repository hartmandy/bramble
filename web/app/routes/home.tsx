import { Link } from 'react-router'
import {
	ClipboardList,
	Camera,
	HeartPulse,
	Archive,
	Check,
	Smartphone,
} from 'lucide-react'
import { JuniperAdBanner } from '~/components/shared/JuniperAdBanner'
import type { Route } from './+types/home'

export function meta({}: Route.MetaArgs) {
	return [
		{ title: 'Bramble - Wildlife Rehabilitation Management' },
		{
			name: 'description',
			content:
				'Track animals in care, log treatments, and stay organized. Built for wildlife rehabbers.',
		},
	]
}

const FEATURES = [
	{
		icon: ClipboardList,
		title: 'Track every animal in your care',
		body: 'Add unlimited animals with species, ID, location, medical notes, and a care plan. Everything you need to know, in one place.',
	},
	{
		icon: HeartPulse,
		title: 'Detailed care logs',
		body: 'Record feedings, medications, treatments, and observations as they happen. Build a full history for every animal you take in.',
	},
	{
		icon: Camera,
		title: 'Photos for every animal',
		body: "Attach photos to track recovery progress and have a visual record of each animal's journey through your care.",
	},
	{
		icon: Archive,
		title: 'Archive for future reference',
		body: 'Archive completed cases instead of deleting them. Look back at past care notes whenever a similar case comes through your door.',
	},
]

const PLAN_FEATURES = [
	'Unlimited animals in care',
	'Care logs & medical notes',
	'Photo storage for every animal',
	'Archive past cases for future reference',
	'Cancel anytime',
]

const SCREENSHOTS = [
	{
		src: '/app/animals-in-care.png',
		alt: 'Animals in Care screen showing active animal records',
		label: 'Animals in Care',
	},
	{
		src: '/app/animal-view.png',
		alt: 'Animal profile with photo, location, and care logs',
		label: 'Animal Profile',
	},
	{
		src: '/app/reminders.png',
		alt: 'Reminders screen with upcoming feeding tasks',
		label: 'Reminders',
	},
	{
		src: '/app/add-log.png',
		alt: 'Add Log Entry form for weight, feeding, and medication',
		label: 'Care Logs',
	},
	{
		src: '/app/medication-converter.png',
		alt: 'Unit Converter for medication volume and dose',
		label: 'Unit Converter',
	},
]

export default function Home() {
	return (
		<div className="flex min-h-screen flex-col bg-white">
			{/* Header */}
			<header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
				<Link to="/" className="flex items-center gap-3">
					<span
						className="text-2xl font-bold"
						style={{
							fontFamily: "'Averia Serif Libre', serif",
							color: '#545A50',
						}}
					>
						Bramble
					</span>
				</Link>
				<div className="flex items-center gap-2 sm:gap-4">
					<Link
						to="/login"
						className="text-sm font-medium text-gray-700 hover:text-gray-900"
					>
						Log in
					</Link>
					<Link
						to="/signup"
						className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:inline-block"
						style={{ backgroundColor: '#545A50' }}
					>
						Get Started
					</Link>
				</div>
			</header>

			{/* Hero */}
			<section className="px-4 py-20 sm:py-28">
				<div className="mx-auto max-w-3xl text-center">
					<img
						src="/bramble.png"
						alt="Bramble"
						className="mx-auto mb-8 h-48 w-48"
					/>
					<h1
						className="mb-6 text-5xl leading-tight md:text-6xl"
						style={{
							fontFamily: "'Source Serif Pro', serif",
							color: '#393E41',
						}}
					>
						Wildlife rehabilitation,{' '}
						<span style={{ color: '#545A50' }}>organized.</span>
					</h1>
					<p className="mx-auto mb-10 max-w-2xl text-lg text-gray-600 md:text-xl">
						Track the animals in your care, log every treatment, and keep a
						complete history for each one — all in one place. Built for
						individual wildlife rehabbers.
					</p>
					<div className="flex flex-col justify-center gap-3 sm:flex-row">
						<Link
							to="/signup"
							className="inline-block rounded-lg px-8 py-4 text-lg font-semibold text-white transition hover:opacity-90"
							style={{ backgroundColor: '#545A50' }}
						>
							Get Started
						</Link>
						<Link
							to="/login"
							className="inline-block rounded-lg border border-gray-300 px-8 py-4 text-lg font-semibold transition hover:bg-gray-50"
							style={{ color: '#393E41' }}
						>
							Log in
						</Link>
					</div>

					<div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
						<a
							href="https://apps.apple.com/us/app/bramble-wildlife-rehab/id6752569971"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:bg-gray-50"
							style={{ color: '#393E41' }}
						>
							<Smartphone
								className="h-4 w-4 shrink-0"
								style={{ color: '#545A50' }}
								aria-hidden
							/>
							Available on iOS
						</a>
						<a
							href="https://play.google.com/store/apps/details?id=com.rehabreach"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:bg-gray-50"
							style={{ color: '#393E41' }}
						>
							<Smartphone
								className="h-4 w-4 shrink-0"
								style={{ color: '#545A50' }}
								aria-hidden
							/>
							Available on Android
						</a>
					</div>
					<p className="mt-4 text-sm text-gray-500">
						One subscription works across web and mobile.
					</p>
				</div>
			</section>

			{/* Features */}
			<section
				id="features"
				className="px-4 py-20"
				style={{ backgroundColor: '#F7F5F0' }}
			>
				<div className="mx-auto max-w-6xl">
					<div className="mb-16 text-center">
						<h2
							className="mb-4 text-3xl md:text-4xl"
							style={{
								fontFamily: "'Source Serif Pro', serif",
								color: '#393E41',
							}}
						>
							Everything you need to care for wildlife
						</h2>
						<p className="mx-auto max-w-2xl text-lg text-gray-600">
							Bramble gives you a single home for every animal, every log, and
							every reminder.
						</p>
					</div>
					<div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
						{FEATURES.map(({ icon: Icon, title, body }) => (
							<div
								key={title}
								className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
							>
								<div
									className="mb-4 flex h-12 w-12 items-center justify-center rounded-full"
									style={{ backgroundColor: '#BCB6AD33' }}
								>
									<Icon className="h-6 w-6" style={{ color: '#545A50' }} />
								</div>
								<h3
									className="mb-2 text-xl font-semibold"
									style={{ color: '#393E41' }}
								>
									{title}
								</h3>
								<p className="text-gray-600">{body}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* App screenshots */}
			<section id="app" className="overflow-hidden px-4 py-20">
				<div className="mx-auto max-w-6xl">
					<div className="mb-12 text-center">
						<h2
							className="mb-4 text-3xl md:text-4xl"
							style={{
								fontFamily: "'Source Serif Pro', serif",
								color: '#393E41',
							}}
						>
							The same care tools, on your phone
						</h2>
						<p className="mx-auto max-w-2xl text-lg text-gray-600">
							Log treatments in the field, check reminders between feeds, and
							keep every animal&apos;s record close at hand.
						</p>
					</div>

					<div className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-4 snap-x snap-mandatory sm:mx-0 sm:justify-center sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 md:gap-5">
						{SCREENSHOTS.map(({ src, alt, label }) => (
							<figure
								key={src}
								className="w-[160px] shrink-0 snap-center sm:w-[150px] md:w-[170px]"
							>
								<div
									className="overflow-hidden rounded-[1.75rem] border-[5px] shadow-lg"
									style={{
										borderColor: '#393E41',
										backgroundColor: '#393E41',
									}}
								>
									<img
										src={src}
										alt={alt}
										width={416}
										height={900}
										loading="lazy"
										decoding="async"
										className="block h-auto w-full"
									/>
								</div>
								<figcaption className="mt-3 text-center text-sm font-medium text-gray-600">
									{label}
								</figcaption>
							</figure>
						))}
					</div>
				</div>
			</section>

			{/* Pricing */}
			<section id="pricing" className="px-4 py-20" style={{ backgroundColor: '#F7F5F0' }}>
				<div className="mx-auto max-w-3xl">
					<div className="mb-12 text-center">
						<h2
							className="mb-4 text-3xl md:text-4xl"
							style={{
								fontFamily: "'Source Serif Pro', serif",
								color: '#393E41',
							}}
						>
							Simple pricing
						</h2>
						<p className="text-lg text-gray-600">
							One plan. Everything included.
						</p>
					</div>

					<div
						className="mx-auto max-w-md rounded-xl border-2 bg-white p-8 shadow-sm"
						style={{ borderColor: '#545A50' }}
					>
						<div className="mb-6 text-center">
							<h3
								className="mb-1 text-2xl font-bold"
								style={{ color: '#393E41' }}
							>
								Individual
							</h3>
							<p className="text-sm text-gray-500">For solo rehabbers</p>
						</div>

						<div className="mb-6 text-center">
							<span className="text-5xl font-bold" style={{ color: '#393E41' }}>
								$4.99
							</span>
							<span className="ml-1 text-gray-500">/month</span>
						</div>

						<ul className="mb-8 space-y-3">
							{PLAN_FEATURES.map(feature => (
								<li key={feature} className="flex items-start gap-3">
									<Check
										className="mt-0.5 h-5 w-5 shrink-0"
										style={{ color: '#545A50' }}
									/>
									<span className="text-gray-700">{feature}</span>
								</li>
							))}
						</ul>

						<Link
							to="/signup"
							className="block w-full rounded-lg px-6 py-3 text-center font-semibold text-white transition hover:opacity-90"
							style={{ backgroundColor: '#545A50' }}
						>
							Get Started
						</Link>
					</div>
				</div>
			</section>

			{/* Juniper */}
			<section className="mt-auto">
				<JuniperAdBanner className="block w-full transition-opacity hover:opacity-90" />
			</section>

			{/* Footer */}
			<footer
				className="px-6 py-10"
				style={{ backgroundColor: '#393E41' }}
			>
				<div className="mx-auto max-w-6xl">
					<div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
						<Link to="/" className="flex items-center gap-3">
							<img src="/bramble.png" alt="Bramble" className="h-8 w-8" />
							<span
								className="text-xl font-bold text-white"
								style={{ fontFamily: "'Averia Serif Libre', serif" }}
							>
								Bramble
							</span>
						</Link>
						<nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-300">
							<a href="#features" className="hover:text-white">
								Features
							</a>
							<a href="#app" className="hover:text-white">
								App
							</a>
							<a href="#pricing" className="hover:text-white">
								Pricing
							</a>
							<Link to="/login" className="hover:text-white">
								Log in
							</Link>
							<Link to="/signup" className="hover:text-white">
								Sign up
							</Link>
						</nav>
					</div>
					<div className="mt-8 flex flex-col items-center gap-2 border-t border-white/10 pt-6 text-sm text-gray-400 sm:flex-row sm:justify-between">
						<span>© {new Date().getFullYear()} Bramble.</span>
						<span className="inline-flex items-center gap-2">
							Built by
							<span
								role="img"
								aria-label="Virtu Studios"
								className="inline-block h-5 w-5 bg-current"
								style={{
									maskImage: 'url(/virtu.svg)',
									WebkitMaskImage: 'url(/virtu.svg)',
									maskRepeat: 'no-repeat',
									WebkitMaskRepeat: 'no-repeat',
									maskSize: 'contain',
									WebkitMaskSize: 'contain',
									maskPosition: 'center',
									WebkitMaskPosition: 'center',
								}}
							/>
							<span>Virtu Studios</span>
						</span>
					</div>
				</div>
			</footer>
		</div>
	)
}
