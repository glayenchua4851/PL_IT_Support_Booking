
export enum DayOfWeek {
  SUNDAY = 0,
  MONDAY = 1,
  TUESDAY = 2,
  WEDNESDAY = 3,
  THURSDAY = 4,
  FRIDAY = 5,
  SATURDAY = 6
}

export interface Availability {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface Booking {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  issue: string;
  analysis?: string; // Gemini's analysis
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

export type UserRole = 'ADMIN' | 'STUDENT';
