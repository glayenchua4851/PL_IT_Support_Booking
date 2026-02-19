
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { UserRole, Availability, Booking, TimeSlot } from './types';
import { StorageService } from './services/storageService';
import { GeminiService } from './services/geminiService';
import Layout from './components/Layout';
import Calendar from './components/Calendar';
import BookingModal from './components/BookingModal';

// Helper to get local YYYY-MM-DD string
const getLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const App: React.FC = () => {
  const [role, setRole] = useState<UserRole>('STUDENT');
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Admin Panel State
  const [adminPassword, setAdminPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [newAvail, setNewAvail] = useState({ 
    date: getLocalDateString(new Date()), 
    start: '09:00', 
    end: '11:00' 
  });

  useEffect(() => {
    setAvailabilities(StorageService.getAvailability());
    setBookings(StorageService.getBookings());
  }, []);

  const handleRoleSwitch = () => {
    if (role === 'STUDENT') {
      setRole('ADMIN');
      setAdminPassword(''); 
    } else {
      setRole('STUDENT');
      setIsLoggedIn(false);
      setAdminPassword(''); 
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === '7026P@ssw0rd') { 
      setIsLoggedIn(true);
      setAdminPassword(''); 
    } else {
      alert('Invalid password!');
      setAdminPassword(''); 
    }
  };

  const handleAddAvailability = () => {
    const nextAvail: Availability = {
      id: Math.random().toString(36).substr(2, 9),
      date: newAvail.date,
      startTime: newAvail.start,
      endTime: newAvail.end
    };
    const updated = [...availabilities, nextAvail];
    setAvailabilities(updated);
    StorageService.saveAvailability(updated);
  };

  const handleDeleteAvailability = (id: string) => {
    const updated = availabilities.filter(a => a.id !== id);
    setAvailabilities(updated);
    StorageService.saveAvailability(updated);
  };

  const handleDeleteBooking = (id: string) => {
    if (window.confirm('Are you sure you want to cancel this booking and free up the slot?')) {
      const updatedBookings = StorageService.deleteBooking(id);
      setBookings([...updatedBookings]); // Ensure a new array reference is set
    }
  };

  const generateSlots = useCallback((date: Date): TimeSlot[] => {
    const dateStr = getLocalDateString(date);
    const dayAvailabilities = availabilities.filter(a => a.date === dateStr);
    const dayBookings = bookings.filter(b => b.date === dateStr);

    const slots: TimeSlot[] = [];
    const SLOT_DURATION_MINUTES = 15;

    dayAvailabilities.forEach(avail => {
      const [startHour, startMin] = avail.startTime.split(':').map(Number);
      const [endHour, endMin] = avail.endTime.split(':').map(Number);

      let current = new Date(date);
      current.setHours(startHour, startMin, 0, 0);

      const end = new Date(date);
      end.setHours(endHour, endMin, 0, 0);

      while (current < end) {
        const slotStart = current.toTimeString().slice(0, 5);
        current.setMinutes(current.getMinutes() + SLOT_DURATION_MINUTES);
        const slotEnd = current.toTimeString().slice(0, 5);
        
        if (current > end) break;

        const isBooked = dayBookings.some(b => b.startTime === slotStart);
        slots.push({ startTime: slotStart, endTime: slotEnd, isBooked });
      }
    });

    return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [availabilities, bookings]);

  const handleBookSlot = async (details: { name: string; email: string; className: string; issue: string }) => {
    if (!selectedSlot) return;
    setIsSubmitting(true);

    const dateStr = getLocalDateString(selectedDate);
    
    const currentBookings = StorageService.getBookings();
    if (currentBookings.some(b => b.date === dateStr && b.startTime === selectedSlot.startTime)) {
      alert('This slot was just booked by someone else. Please choose another.');
      setIsSubmitting(false);
      setIsModalOpen(false);
      return;
    }

    const analysis = await GeminiService.analyzeIssue(details.issue);

    const newBooking: Booking = {
      id: Math.random().toString(36).substr(2, 9),
      date: dateStr,
      startTime: selectedSlot.startTime,
      endTime: selectedSlot.endTime,
      studentName: details.name,
      studentEmail: details.email,
      studentClass: details.className,
      issue: details.issue,
      analysis
    };

    StorageService.saveBooking(newBooking);
    setBookings(prev => [...prev, newBooking]);

    try {
      const emailDraft = await GeminiService.generateNotificationEmail(newBooking);
      console.log("%c--- SIMULATED EMAIL NOTIFICATION ---", "color: #4f46e5; font-weight: bold; font-size: 14px;");
      console.log("%cTo: glayen_chua@moe.edu.sg", "font-weight: bold;");
      console.log(`Subject: ${emailDraft.subject}`);
      console.log(`Message:\n${emailDraft.body}`);
      console.log("%c------------------------------------", "color: #4f46e5;");
    } catch (e) {
      console.warn("Notification simulation failed, but booking was saved.");
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    setSelectedSlot(null);
    alert("Booking confirmed! Mr. Glayen Chua has been notified via email.");
  };

  // Safe sorting for display
  const sortedBookings = useMemo(() => {
    return [...bookings].sort((a, b) => {
      const dateDiff = a.date.localeCompare(b.date);
      if (dateDiff !== 0) return dateDiff;
      return a.startTime.localeCompare(b.startTime);
    });
  }, [bookings]);

  const sortedAvailabilities = useMemo(() => {
    return [...availabilities].sort((a, b) => {
      const dateDiff = a.date.localeCompare(b.date);
      if (dateDiff !== 0) return dateDiff;
      return a.startTime.localeCompare(b.startTime);
    });
  }, [availabilities]);

  const currentSlots = generateSlots(selectedDate);
  const availableSlotsOnly = currentSlots.filter(s => !s.isBooked);

  return (
    <Layout 
      title="PLMGSS IT Support Booking Portal" 
      role={role} 
      onSwitchRole={handleRoleSwitch}
    >
      {role === 'ADMIN' && !isLoggedIn ? (
        <div className="max-w-md mx-auto mt-20 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
          <h2 className="text-2xl font-bold text-center mb-6 text-slate-800">Admin Login</h2>
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Access Password</label>
              <input 
                type="password" 
                autoComplete="off"
                className="w-full px-4 py-3 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-white"
                placeholder="Enter password"
                value={adminPassword}
                onChange={e => setAdminPassword(e.target.value)}
              />
            </div>
            <button className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all">
              Login to Admin
            </button>
          </form>
        </div>
      ) : role === 'ADMIN' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                Set Specific Date Availability
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Date</label>
                  <input 
                    type="date"
                    className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white"
                    value={newAvail.date}
                    onChange={e => setNewAvail(prev => ({ ...prev, date: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Start Time</label>
                    <input type="time" className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white" value={newAvail.start} onChange={e => setNewAvail(prev => ({ ...prev, start: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">End Time</label>
                    <input type="time" className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white" value={newAvail.end} onChange={e => setNewAvail(prev => ({ ...prev, end: e.target.value }))} />
                  </div>
                </div>
                <button 
                  onClick={handleAddAvailability}
                  className="w-full py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Add Date Period
                </button>
              </div>
            </section>

            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold mb-4 text-slate-700">All Availability Records</h3>
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                {sortedAvailabilities.length === 0 ? (
                  <p className="text-sm text-slate-400 italic">No specific availability set yet.</p>
                ) : (
                  sortedAvailabilities.map(a => (
                    <div key={a.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 group">
                      <div className="text-sm">
                        <span className="font-bold text-indigo-700 text-xs">{new Date(a.date + 'T00:00:00').toLocaleDateString()}</span>
                        <p className="text-slate-600">{a.startTime} - {a.endTime}</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteAvailability(a.id)}
                        className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                Current Consultations (Earliest First)
              </h3>
              <div className="space-y-4">
                {sortedBookings.length === 0 ? (
                  <div className="text-center py-20 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                    <p className="text-slate-400">No students have booked yet.</p>
                  </div>
                ) : (
                  sortedBookings.map(b => (
                    <div key={b.id} className="p-5 border border-slate-100 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow relative">
                      <button 
                        onClick={() => handleDeleteBooking(b.id)}
                        title="Cancel booking and free up slot"
                        className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-full transition-all"
                      >
                         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-bold text-slate-900 text-lg">{b.studentName}</h4>
                          <p className="text-xs text-slate-500 font-medium mb-1">{b.studentEmail}</p>
                          <span className="text-xs font-semibold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full uppercase">{b.studentClass}</span>
                        </div>
                        <div className="text-right pr-8">
                          <p className="text-sm font-bold text-slate-800">{new Date(b.date + 'T00:00:00').toLocaleDateString()}</p>
                          <p className="text-sm text-slate-500">{b.startTime} - {b.endTime}</p>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="p-3 bg-slate-50 rounded-xl">
                          <p className="text-sm font-medium text-slate-400 uppercase text-[10px] mb-1">Issue Description</p>
                          <p className="text-slate-700 text-sm">{b.issue}</p>
                        </div>
                        {b.analysis && (
                          <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                            <p className="text-xs font-bold text-indigo-600 uppercase mb-1 flex items-center gap-1">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 14.95a1 1 0 011.414 0l.707.707a1 1 0 01-1.414 1.414l-.707-.707a1 1 0 010-1.414zM15.657 14.243a1 1 0 00-1.414 1.414l.707.707a1 1 0 001.414-1.414l-.707-.707z" /></svg>
                              Gemini Analysis
                            </p>
                            <p className="text-indigo-800 text-sm italic">"{b.analysis}"</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 lg:col-span-4">
            <h2 className="text-xl font-bold text-slate-800 mb-6 px-1">1. Select a Date</h2>
            <Calendar onDateSelect={setSelectedDate} selectedDate={selectedDate} />
            <div className="mt-6 p-6 bg-indigo-50 rounded-2xl border border-indigo-100 hidden md:block">
              <h4 className="font-extrabold text-2xl text-indigo-900 mb-2">Require IT support?</h4>
              <p className="text-sm text-indigo-700 leading-relaxed">
                Kindly select an available booking slot from the list provided. Each session is 15 minutes. Punctuality is appreciated.
              </p>
            </div>
          </div>
          
          <div className="md:col-span-7 lg:col-span-8">
            <h2 className="text-xl font-bold text-slate-800 mb-6 px-1">
              2. Available Slots for {selectedDate.toLocaleDateString('default', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </h2>
            
            {availableSlotsOnly.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border-2 border-dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-600 mb-1">No available slots</h3>
                <p className="text-slate-400">All slots are taken or none were set. Please try another date.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableSlotsOnly.map((slot, idx) => (
                  <button
                    key={idx}
                    onClick={() => { setSelectedSlot(slot); setIsModalOpen(true); }}
                    className="p-6 rounded-2xl border-2 border-white bg-white hover:border-indigo-500 hover:shadow-xl shadow-sm text-slate-700 transition-all relative overflow-hidden group active:scale-95"
                  >
                    <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                       <svg className="w-5 h-5 text-indigo-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    </div>
                    <span className="block text-2xl font-black mb-1 tracking-tight">{slot.startTime}</span>
                    <span className="block text-sm font-medium opacity-60">{slot.endTime} End</span>
                    <div className="mt-3 flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-green-500">Available</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isModalOpen && selectedSlot && (
        <BookingModal 
          slot={selectedSlot} 
          date={selectedDate} 
          onClose={() => setIsModalOpen(false)} 
          onSubmit={handleBookSlot}
          isSubmitting={isSubmitting}
        />
      )}
    </Layout>
  );
};

export default App;
