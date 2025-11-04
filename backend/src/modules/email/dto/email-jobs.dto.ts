/**
 * DTOs para os diferentes tipos de jobs de email
 */

// 1. Welcome Email
export interface WelcomeEmailData {
  to: string;
  userName: string;
  studioName: string;
  loginUrl: string;
}

// 2. Invite Email
export interface InviteEmailData {
  to: string;
  inviterName: string;
  studioName: string;
  role: string;
  inviteUrl: string;
}

// 3. Booking Cancelled Email
export interface BookingCancelledEmailData {
  to: string;
  studentName: string;
  date: string;
  time: string;
  studioName: string;
}

// 4. Reminder 24h Email
export interface Reminder24hEmailData {
  to: string;
  studentName: string;
  date: string;
  time: string;
  instructorName: string;
  studioName: string;
}

// 5. Reminder 2h Email
export interface Reminder2hEmailData {
  to: string;
  studentName: string;
  date: string;
  time: string;
  instructorName: string;
  studioAddress: string;
  studioName: string;
}

// 6. Credits Expiring Email
export interface CreditsExpiringEmailData {
  to: string;
  studentName: string;
  creditsCount: number;
  expiresAt: string;
  studioName: string;
}

// 7. Announcement Email
export interface AnnouncementEmailData {
  to: string;
  userName: string;
  title: string;
  message: string;
  studioName: string;
}

/**
 * Enum com todos os tipos de email
 */
export enum EmailType {
  WELCOME = 'welcome',
  INVITE = 'invite',
  BOOKING_CANCELLED = 'booking-cancelled',
  REMINDER_24H = 'reminder-24h',
  REMINDER_2H = 'reminder-2h',
  CREDITS_EXPIRING = 'credits-expiring',
  ANNOUNCEMENT = 'announcement',
}

/**
 * Interface genérica para Job de email
 */
export interface EmailJobData {
  type: EmailType;
  data:
    | WelcomeEmailData
    | InviteEmailData
    | BookingCancelledEmailData
    | Reminder24hEmailData
    | Reminder2hEmailData
    | CreditsExpiringEmailData
    | AnnouncementEmailData;
}
