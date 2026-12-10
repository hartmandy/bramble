import React from 'react'
import { Link, redirect, useFetcher } from 'react-router'
import type { Route } from './+types/login'
import { auth } from '../config/firebase'
import { signInWithEmailAndPassword } from 'firebase/auth'
import {
	createSessionCookie,
	createSessionCookieHeader,
} from '../utils/session.server'

export function meta({}: Route.MetaArgs) {
	return [
		{ title: 'Login - Bramble' },
		{ name: 'description', content: 'Login to your account' },
	]
}

// Create session cookie from Firebase ID token
export async function action({ request }: Route.ActionArgs) {
	const formData = await request.formData()

	// Handle client-side errors passed through
	const clientError = formData.get('error') as string
	if (clientError) {
		return { error: clientError }
	}

	const idToken = formData.get('idToken') as string
	if (!idToken) {
		return { error: 'No ID token provided' }
	}

	try {
		const sessionCookie = await createSessionCookie(idToken)

		// Set the session cookie; dashboard access is gated by RevenueCat + Firestore.
		return redirect('/dashboard', {
			headers: {
				'Set-Cookie': createSessionCookieHeader(sessionCookie),
			},
		})
	} catch (error) {
		console.error('[Login Action] Failed to create session:', error);
		return { error: 'Failed to create session' }
	}
}

export default function Login() {
	const fetcher = useFetcher<typeof action>()
	const [isSubmitting, setIsSubmitting] = React.useState(false)
	const [showPassword, setShowPassword] = React.useState(false)

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		// Prevent default form submission
		e.preventDefault()
		e.stopPropagation()

		const formData = new FormData(e.currentTarget)
		const email = formData.get('email') as string
		const password = formData.get('password') as string

		setIsSubmitting(true)

		try {
			if (!auth) {
				throw new Error('Authentication service is not available')
			}

			// Sign in with Firebase client SDK
			const userCredential = await signInWithEmailAndPassword(
				auth,
				email,
				password,
			)

			// Get the ID token, then hand it to the action. The action sets the
			// session cookie and redirects to /dashboard; react-router follows the
			// redirect for us.
			const idToken = await userCredential.user.getIdToken()
			fetcher.submit({ idToken }, { method: 'POST' })
		} catch (err: any) {
			console.error('Login: Error during sign in', err);
			setIsSubmitting(false)
			fetcher.submit(
				{ error: friendlyAuthError(err) },
				{ method: 'POST' },
			)
		}
	}

	function friendlyAuthError(err: any): string {
		const code: string = err?.code || ''
		switch (code) {
			case 'auth/invalid-credential':
			case 'auth/wrong-password':
			case 'auth/user-not-found':
				return 'Incorrect email or password. Please try again.'
			case 'auth/invalid-email':
				return 'Please enter a valid email address.'
			case 'auth/user-disabled':
				return 'This account has been disabled. Contact support for help.'
			case 'auth/too-many-requests':
				return 'Too many failed attempts. Please wait a moment and try again, or reset your password.'
			case 'auth/network-request-failed':
				return 'Network error. Check your connection and try again.'
			default:
				return 'Unable to log in. Please try again.'
		}
	}

	return (
		<div
			className="flex min-h-screen items-center justify-center px-4"
			style={{ backgroundColor: '#BCB6AD' }}
		>
			<div className="w-full max-w-md rounded-xl bg-white p-8 shadow-xl">
				<div className="mb-8 text-center">
					<Link to="/" className="mb-4 inline-flex items-center gap-2">
						<img src="/bramble.png" alt="Bramble" className="h-12 w-12" />
					</Link>
					<h1 className="text-3xl font-bold text-gray-800">Welcome Back</h1>
					<p className="mt-2 text-gray-600">Login to your account</p>
				</div>

				{fetcher.data?.error && (
					<div className="mb-4 rounded-lg bg-red-50 p-3 text-red-600">
						{fetcher.data.error}
					</div>
				)}

				<fetcher.Form
					onSubmit={handleSubmit}
					method="post"
					className="space-y-6"
				>
					{/* Hidden field to prevent credentials in URL if form somehow submits */}
					<input type="hidden" name="noCredentials" value="true" />

					<div>
						<label
							htmlFor="email"
							className="mb-2 block text-sm font-medium text-gray-700"
						>
							Email
						</label>
						<input
							id="email"
							name="email"
							type="email"
							required
							autoComplete="email"
							className="focus:ring-bramble w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:ring-2 [&:-webkit-autofill:active]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill:active]:[-webkit-text-fill-color:rgb(17,24,39)!important] [&:-webkit-autofill:focus]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill:focus]:[-webkit-text-fill-color:rgb(17,24,39)!important] [&:-webkit-autofill:hover]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill:hover]:[-webkit-text-fill-color:rgb(17,24,39)!important] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill]:[-webkit-text-fill-color:rgb(17,24,39)!important]"
							placeholder="you@example.com"
						/>
					</div>

					<div>
						<label
							htmlFor="password"
							className="mb-2 block text-sm font-medium text-gray-700"
						>
							Password
						</label>
						<div className="relative">
							<input
								id="password"
								name="password"
								type={showPassword ? 'text' : 'password'}
								required
								autoComplete="current-password"
								className="focus:ring-bramble w-full rounded-lg border border-gray-300 bg-white px-4 py-3 pr-12 text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:ring-2 [&:-webkit-autofill:active]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill:active]:[-webkit-text-fill-color:rgb(17,24,39)!important] [&:-webkit-autofill:focus]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill:focus]:[-webkit-text-fill-color:rgb(17,24,39)!important] [&:-webkit-autofill:hover]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill:hover]:[-webkit-text-fill-color:rgb(17,24,39)!important] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_rgb(255,255,255)!important] [&:-webkit-autofill]:[-webkit-text-fill-color:rgb(17,24,39)!important]"
								placeholder="••••••••"
							/>
							<button
								type="button"
								onClick={() => setShowPassword(!showPassword)}
								className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
							>
								{showPassword ? (
									<svg
										xmlns="http://www.w3.org/2000/svg"
										fill="none"
										viewBox="0 0 24 24"
										strokeWidth={1.5}
										stroke="currentColor"
										className="h-5 w-5"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
										/>
									</svg>
								) : (
									<svg
										xmlns="http://www.w3.org/2000/svg"
										fill="none"
										viewBox="0 0 24 24"
										strokeWidth={1.5}
										stroke="currentColor"
										className="h-5 w-5"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
										/>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
										/>
									</svg>
								)}
							</button>
						</div>
					</div>

					<button
						type="submit"
						disabled={isSubmitting}
						className="bg-bramble hover:bg-bramble-dark w-full rounded-lg py-3 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
					>
						{isSubmitting ? 'Logging in...' : 'Login'}
					</button>
				</fetcher.Form>

				<p className="mt-6 text-center text-gray-600">
					Don't have an account?{' '}
					<Link
						to="/signup"
						className="text-bramble font-semibold hover:underline"
					>
						Sign up
					</Link>
				</p>
			</div>
		</div>
	)
}
