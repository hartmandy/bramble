import { useState } from 'react'
import { redirect } from 'react-router'
import type { Route } from './+types/_index'
import { HelpCircle } from 'lucide-react'
import {
	getUserFromSession,
	createLogoutCookieHeader,
} from '~/utils/session.server'
import {
	getUser,
	updateUser,
	getUserStats,
	getUserCareStats,
} from '~/services/database.server'
import { LoadingState } from '~/components/ui/loading-state'
import SubscriptionManagement from '~/components/SubscriptionManagement'
import { UserInfoCard } from './components/UserInfoCard'
import { AccountInfoCard } from './components/AccountInfoCard'
import { AccountActions } from './components/AccountActions'
import { DeleteAccountDialog } from './components/DeleteAccountDialog'
import { CareImpactCard } from './components/CareImpactCard'

export function meta({}: Route.MetaArgs) {
	return [
		{ title: 'Profile - Bramble' },
		{ name: 'description', content: 'Manage your profile settings' },
	]
}

export async function loader({ request }: Route.LoaderArgs) {
	const sessionUser = await getUserFromSession(request)
	if (!sessionUser) {
		throw redirect('/login')
	}

	const user = await getUser(sessionUser.uid)
	if (!user) {
		throw redirect('/login')
	}

	// Load care stats
	const [userStats, careStats] = await Promise.all([
		getUserStats(user.id),
		getUserCareStats(user.id),
	])

	return { user, userStats, careStats }
}

export async function action({ request }: Route.ActionArgs) {
	const sessionUser = await getUserFromSession(request)
	if (!sessionUser) {
		return { error: 'Not authenticated' }
	}

	const user = await getUser(sessionUser.uid)
	if (!user) {
		return { error: 'User not found' }
	}

	const formData = await request.formData()
	const intent = formData.get('intent') as string

	if (intent === 'updateName') {
		const name = (formData.get('name') as string)?.trim()
		if (!name) {
			return { error: 'Name is required' }
		}

		try {
			await updateUser(user.id, { name })
			return { success: true, intent: 'updateName' }
		} catch (error: any) {
			console.error('Error updating name:', error);
			return { error: error.message || 'Failed to update name' }
		}
	}

	if (intent === 'logout') {
		return redirect('/login', {
			headers: {
				'Set-Cookie': createLogoutCookieHeader(),
			},
		})
	}

	return { error: 'Invalid intent' }
}

export default function Profile({ loaderData }: Route.ComponentProps) {
	const { user, userStats, careStats } = loaderData
	const [showDeleteModal, setShowDeleteModal] = useState(false)

	const confirmDeleteAccount = () => {
		if (
			window.confirm(
				'Are you sure you want to delete your account? This action cannot be undone and will permanently delete all your data.',
			)
		) {
			setShowDeleteModal(true)
		}
	}

	if (!user) {
		return <LoadingState message="Loading profile..." />
	}

	return (
		<div className="max-w-7xl space-y-6 pb-20">
			<div>
				<h1 className="text-3xl font-bold">Profile</h1>
				<p className="text-muted-foreground mt-2">
					Manage your account settings and preferences
				</p>
			</div>

			{/* Care Impact */}
			<CareImpactCard
				userId={user.id}
				initialStats={userStats}
				initialCareStats={careStats}
				user={user}
			/>

			{/* User Info, Account Information, and Account Actions */}
			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				<UserInfoCard user={user} />
				<AccountInfoCard user={user} />
				<AccountActions onDeleteClick={confirmDeleteAccount} />
			</div>

			{/* Subscription Management */}
			<SubscriptionManagement user={user} />

			{/* Delete Confirmation Modal */}
			<DeleteAccountDialog
				open={showDeleteModal}
				onOpenChange={setShowDeleteModal}
			/>

			{/* Help Section */}
			<div className="bg-muted/30 rounded-lg border p-6 text-center">
				<div className="mb-2 flex items-center justify-center gap-3">
					<HelpCircle className="text-muted-foreground h-5 w-5" />
					<h3 className="text-lg font-semibold">Need Help?</h3>
				</div>
				<p className="text-muted-foreground text-sm">
					Email us at{' '}
					<a
						href="mailto:hello@virtu-studios.com"
						className="text-bramble-foreground font-medium hover:underline"
					>
						hello@virtu-studios.com
					</a>
				</p>
			</div>
		</div>
	)
}
