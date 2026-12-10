export type SubscriptionStatus =
  | "active"
  | "in_grace"
  | "on_hold"
  | "canceled"
  | "expired"
  | "inactive";

export type SubscriptionProvider = "apple" | "google" | "stripe";

export interface UserSubscription {
  status: SubscriptionStatus;
  type: "individual" | "center";
  provider: SubscriptionProvider;
  providerSubId: string; // Apple originalTransactionId / Play purchaseToken / Stripe sub_xxx
  productId: string;
  expiresAt: Date;
  willRenew: boolean;
  startedAt: Date;
  updatedAt: Date;
  cancelAtPeriodEnd?: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phoneNumber?: string; // Optional — collected for legacy users but no longer required at signup
  title?: ("phone" | "transport" | "rehab" | "volunteer")[]; // Deprecated - kept for backward compatibility
  role?: "admin" | "rehabber" | "volunteer"; // for center users only
  subscriptionType: "individual" | "center";
  subscriptionStatus?: "active" | "inactive"; // Legacy mirror — derived from subscription.status by Cloud Functions
  subscription?: UserSubscription; // New normalized field. Source of truth, written only by Cloud Functions.
  subscriptionLinkToken?: string; // UUID v4 used as Apple appAccountToken to map purchases back to this user
  isPrimaryAccount?: boolean; // True for center admin or individual user who pays
  purchasePlatform?: "web" | "ios" | "android"; // Where subscription was purchased (legacy mirror of subscription.provider)
  stripeCustomerId?: string; // For web subscriptions
  stripeSubscriptionId?: string; // For web subscriptions
  centerId?: string; // Primary center for center users
  centerName?: string; // Center name for display purposes
  associatedCenterIds?: string[]; // Centers that individual users can access foster boards for
  isAdmin: boolean;
  notificationSettings?: {
    chatMentions: boolean;
    fosterPosts: boolean; // New foster posts
    fosterMentions: boolean; // Mentions in foster comments
    careLogs: boolean; // Mentions in care logs
    schedule: boolean;
  };
  createdAt: Date;
  photoUrl?: string;
}

export interface UserStats {
  id: string;
  userId: string;
  lifetimeAnimalsHelped: number; // Total count of unique animals ever helped
  lifetimePersonalAnimals: number; // Personal animals helped
  lifetimeCenterAnimals: number; // Center animals helped
  lastUpdated: Date;
}

export interface Center {
  id: string;
  name: string;
  adminUserId: string;
  address?: string;
  phoneNumber?: string;
  email?: string;
  createdAt: Date;
  subscriptionStatus: "active" | "inactive";
}

export interface Invitation {
  id: string;
  centerId: string;
  centerName: string;
  role: "rehabber" | "volunteer";
  email?: string; // Optional: for email-specific invites
  code: string; // Unique invitation code
  createdBy: string; // Admin who created the invite
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
  usedBy?: string; // User ID who used the invite
  usedAt?: Date; // When the invitation was used
}

export interface FosterBoardInvitation {
  id: string;
  centerId: string;
  centerName: string;
  invitedUserId?: string; // Specific user ID if known
  invitedEmail?: string; // Email for invitation
  type: "foster_access"; // Type of access being granted
  code: string; // Unique invitation code
  createdBy: string; // Admin who created the invite
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
  usedBy?: string; // User ID who accepted
  usedAt?: Date;
}

export interface Animal {
  id: string;
  userId: string;
  // Note: Personal animals should NEVER have centerId - that's for CenterAnimal
  animalId?: string; // Unique identifier for animal (e.g., bird band number)
  name: string;
  category?: string; // Mammals, Birds, Reptiles, etc.
  species: string; // Animal type: Squirrel, Robin, etc.
  speciesDetail?: string; // Specific details: Western Gray Squirrel, etc.
  photoUrl?: string;
  location?: string; // cage number, room, etc.
  medicalNotes?: string; // medical observations and notes
  medicationNeeded?: string; // medications required
  carePlan?: string; // Care plan for the animal
  status: "in_care" | "transferred" | "deceased" | "released" | "archived";
  scheduledDeletion?: Date; // Auto-delete date for transferred/deceased animals
  archivedAt?: Date; // When the animal was archived
  archivedBy?: string; // User who archived the animal
  photosRetained?: boolean; // Whether photos were kept when archived
  createdAt: Date;
  updatedAt: Date;
}

export interface CenterAnimal {
  id: string;
  centerId: string;
  animalId?: string; // Unique identifier for animal (e.g., bird band number)
  name: string;
  category?: string; // Mammals, Birds, Reptiles, etc.
  species: string; // Animal type: Squirrel, Robin, etc.
  speciesDetail?: string; // Specific details: Western Gray Squirrel, etc.
  photoUrl?: string;
  status: "in_care" | "transferred" | "deceased" | "released" | "archived";
  scheduledDeletion?: Date; // Auto-delete date for transferred/deceased animals
  archivedAt?: Date; // When the animal was archived
  archivedBy?: string; // User who archived the animal
  photosRetained?: boolean; // Whether photos were kept when archived
  location?: string; // cage number, room, etc.
  medicationNeeded?: string; // medications required
  carePlan?: string; // Care plan for the animal
  primaryCaretaker?: string; // userId of main rehabber (not name)
  createdAt: Date;
  updatedAt: Date;
}

export interface AnimalLog {
  id: string;
  animalId: string;
  userId: string;
  date: Date;
  time: Date;
  weight?: number; // Optional weight
  bathroomHabits?: string; // Optional
  feedingAmount?: string; // Optional
  medication?: string; // Medication name
  medicationStrength?: string; // Medication dosage/strength
  observationPhotos?: string[]; // URLs of observation photos/videos
  carePlan?: string; // Care plan notes
  notes?: string; // Optional general notes
  mentions?: string[]; // Array of mentioned user IDs
  createdAt: Date;
}

export interface CenterAnimalLog {
  id: string;
  centerAnimalId: string;
  centerId: string;
  userId: string; // who made the log entry
  userName?: string; // name of who made the log entry
  date: Date;
  time: Date;
  weight?: number; // Optional weight
  bathroomHabits?: string; // Optional
  feedingAmount?: string; // Optional
  medication?: string; // Medication name
  medicationStrength?: string; // Medication dosage/strength
  observationPhotos?: string[]; // URLs of observation photos/videos
  carePlan?: string; // Care plan notes
  notes?: string; // Optional general notes
  mentions?: string[]; // Array of mentioned user IDs
  createdAt: Date;
}

export interface FosterPost {
  id: string;
  centerId: string;
  centerName: string; // Display name of the center
  userId: string;
  animalName: string;
  imageUrl: string;
  phoneNumber: string;
  reporterName: string; // Name of the person who found/reported the animal
  location: string;
  notes: string;
  hasMedicalNeed: boolean; // Indicates if animal needs immediate medical attention
  transportNeeded: boolean; // Whether transport is needed
  transportDestination?: string; // Where the animal needs to go
  transportDestinationAddress?: string; // Full address for GPS/navigation
  status: "active" | "calling" | "transporting" | "done";
  statusUpdatedBy?: string;
  statusUpdatedByName?: string;
  statusUpdatedAt?: Date;
  scheduledDeletion?: Date; // Auto-delete date for done posts
  createdAt: Date;
}

export interface FosterComment {
  id: string;
  postId: string;
  centerId: string; // Needed for security rules
  userId: string;
  userName: string; // Display name for the comment
  text: string;
  imageUrl?: string; // Optional image attachment
  mentions?: string[]; // Array of mentioned user IDs
  createdAt: Date;
}

export interface ChatMessage {
  id: string;
  centerId: string;
  userId: string;
  userName: string;
  userRole?: "admin" | "rehabber" | "volunteer";
  text?: string;
  imageUrl?: string;
  mentions?: string[]; // Array of mentioned user IDs
  createdAt: Date;
}

export interface ScheduleEvent {
  id: string;
  userId: string; // Owner of the event (individual schedule)
  centerId?: string; // For center events
  title: string;
  type:
    | "feeding"
    | "medication"
    | "cleaning"
    | "exercise"
    | "appointment"
    | "custom"
    | "volunteer_shift"
    | "center_task";
  animalId?: string; // Link to specific animal if relevant
  centerAnimalId?: string; // Link to center animal if relevant
  date: Date;
  time: Date;
  endTime?: Date; // Optional end time
  description?: string; // Additional notes
  reminderEnabled: boolean;
  reminderTime?: number; // Minutes before event to remind (5, 10, 15, 30, 60)
  isRecurring: boolean;
  recurrence?: {
    frequency: "daily" | "weekly" | "monthly";
    interval: number; // Every X days/weeks/months (1 = every day, 2 = every 2 days, etc.)
    endDate?: Date; // When to stop recurring
    endAfter?: number; // Stop after X occurrences
    daysOfWeek?: number[]; // For weekly recurrence: [0,1,2,3,4,5,6] where 0=Sunday
  };
  parentEventId?: string; // For recurring events, reference to the original event
  isRecurringInstance: boolean; // True if this is a generated instance of a recurring event
  completed: boolean; // Track if the event was completed
  completedAt?: Date;
  notificationIds?: string[]; // IDs of scheduled notifications for this event
  // Volunteer shift properties
  assignedVolunteers?: string[]; // User IDs of assigned volunteers
  maxVolunteers?: number; // Maximum number of volunteers needed
  createdAt: Date;
}

export interface ShiftRequest {
  id: string;
  shiftId: string; // ScheduleEvent id
  userId: string; // Volunteer requesting the shift
  userName: string; // For display
  centerId: string;
  status: "pending" | "approved" | "denied";
  requestedAt: Date;
  processedAt?: Date;
  processedBy?: string; // Admin who approved/denied
  processedByName?: string; // For display
  notes?: string; // Optional notes from volunteer or admin
}

export interface CenterDocument {
  id: string;
  centerId: string;
  title: string;
  fileName: string;
  fileUrl: string;
  fileType: "pdf" | "image";
  fileSize: number;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string; // User who should see the notification
  type:
    | "chat_mention"
    | "care_log_mention"
    | "foster_comment_mention"
    | "new_foster_post";
  sourceId: string; // ID of the message/log/comment/post
  sourceType:
    | "chat"
    | "animalLog"
    | "centerAnimalLog"
    | "fosterComment"
    | "fosterPost";
  animalId?: string; // For care logs
  centerAnimalId?: string; // For center care logs
  fosterPostId?: string; // For foster comments and posts
  centerId?: string; // For center-specific notifications
  message: string; // Brief notification text
  createdBy: string; // User who triggered the notification
  createdByName: string; // Name of user who triggered it
  read: boolean;
  createdAt: Date;
  readAt?: Date;
}
