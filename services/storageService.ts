
import { Availability, Booking } from '../types';

const KEYS = {
  AVAILABILITY: 'it_consult_availability',
  BOOKINGS: 'it_consult_bookings'
};

export const StorageService = {
  getAvailability: (): Availability[] => {
    const data = localStorage.getItem(KEYS.AVAILABILITY);
    return data ? JSON.parse(data) : [];
  },

  saveAvailability: (availabilities: Availability[]) => {
    localStorage.setItem(KEYS.AVAILABILITY, JSON.stringify(availabilities));
  },

  getBookings: (): Booking[] => {
    const data = localStorage.getItem(KEYS.BOOKINGS);
    return data ? JSON.parse(data) : [];
  },

  saveBooking: (booking: Booking) => {
    const bookings = StorageService.getBookings();
    bookings.push(booking);
    localStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));
  },

  deleteBooking: (id: string) => {
    const bookings = StorageService.getBookings().filter(b => b.id !== id);
    localStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));
    return bookings;
  },

  deleteAvailability: (id: string) => {
    const availabilities = StorageService.getAvailability().filter(a => a.id !== id);
    StorageService.saveAvailability(availabilities);
  }
};
