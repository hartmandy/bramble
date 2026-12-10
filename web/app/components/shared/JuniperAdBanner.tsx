export function JuniperAdBanner({ className }: { className?: string }) {
	return (
		<a
			href="https://juniper.wiki"
			target="_blank"
			rel="noopener noreferrer"
			className={
				className ??
				'block w-full cursor-pointer overflow-hidden rounded-lg transition-opacity hover:opacity-90'
			}
		>
			<img
				src="/juniper.png"
				alt="View care guides on Juniper"
				className="h-auto w-full"
			/>
		</a>
	)
}
