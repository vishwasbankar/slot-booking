"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Slot = {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  availableSeats: number;
  status: string;
};

type Booking = {
  _id: string;
  slot: Slot;
};

type AuthPayload = {
  token?: string;
  user?: { name?: string; email?: string };
};

type MessageTone = "info" | "success" | "error";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function Home() {
  const [auth, setAuth] = useState<AuthPayload>({});
  const [slots, setSlots] = useState<Slot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<MessageTone>("info");
  const [pendingBookingIds, setPendingBookingIds] = useState<string[]>([]);
  const pendingBookingIdsRef = useRef<string[]>([]);

  const loadSlots = async () => {
    try {
      const res = await fetch(`${API_URL}/slots`);
      const data = await res.json();
      if (data.success) {
        setSlots(data.slots || []);
      }
    } catch {
      setMessage("Unable to refresh slots right now.");
      setMessageTone("error");
    }
  };

  const loadBookings = async () => {
    const token = auth.token;
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/slots/me/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setBookings(data.bookings || []);
      }
    } catch {
      setMessage("Unable to refresh bookings right now.");
      setMessageTone("error");
    }
  };

  useEffect(() => {
    void loadSlots();
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [auth.token]);

  const submitAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setMessageTone("info");

    const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);
    if (!data.success) {
      setMessage(data.message || "Unable to continue");
      setMessageTone("error");
      return;
    }

    setAuth({ token: data.token, user: data.user });
    setMessage(mode === "login" ? "Welcome back" : "Account created");
    setMessageTone("success");
    setForm({ name: "", email: "", password: "" });
  };

  const bookSlot = async (slotId: string) => {
    if (!auth.token) return;
    if (pendingBookingIdsRef.current.includes(slotId)) return;

    pendingBookingIdsRef.current = [...pendingBookingIdsRef.current, slotId];
    setPendingBookingIds([...pendingBookingIdsRef.current]);
    setLoading(true);
    setMessage(null);
    setMessageTone("info");

    try {
      const res = await fetch(`${API_URL}/slots/${slotId}/book`, {
        method: "POST",
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      const data = await res.json();
      setMessage(data.message || "Booking updated");
      setMessageTone(data.success ? "success" : "error");
      if (data.success) {
        await loadSlots();
        await loadBookings();
      }
    } catch {
      setMessage("Unable to complete the booking.");
      setMessageTone("error");
    } finally {
      pendingBookingIdsRef.current = pendingBookingIdsRef.current.filter((id) => id !== slotId);
      setPendingBookingIds([...pendingBookingIdsRef.current]);
      setLoading(false);
    }
  };

  const cancelBooking = async (bookingId: string) => {
    if (!auth.token) return;
    if (loading) return;

    setLoading(true);
    setMessage(null);
    setMessageTone("info");
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      const data = await res.json();
      setMessage(data.message || "Booking cancelled");
      setMessageTone(data.success ? "success" : "error");
      if (data.success) {
        await loadSlots();
        await loadBookings();
      }
    } catch {
      setMessage("Unable to cancel the booking.");
      setMessageTone("error");
    } finally {
      setLoading(false);
    }
  };

  const isLoggedIn = useMemo(() => Boolean(auth.token), [auth.token]);

  const bannerClassName =
    messageTone === "success"
      ? "rounded-xl bg-emerald-600 px-4 py-3 text-sm text-white"
      : messageTone === "error"
        ? "rounded-xl bg-rose-600 px-4 py-3 text-sm text-white"
        : "rounded-xl bg-slate-900 px-4 py-3 text-sm text-white";

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between rounded-2xl bg-white p-4 shadow">
          <div>
            <p className="text-sm text-slate-500">Slot Booking System</p>
            <h1 className="text-2xl font-semibold">Secure booking for limited-capacity slots</h1>
          </div>
          {!isLoggedIn ? (
            <div className="flex gap-2">
              <button className={`rounded-full px-4 py-2 ${mode === "login" ? "bg-slate-900 text-white" : "bg-slate-100"}`} onClick={() => setMode("login")}>Login</button>
              <button className={`rounded-full px-4 py-2 ${mode === "register" ? "bg-slate-900 text-white" : "bg-slate-100"}`} onClick={() => setMode("register")}>Register</button>
            </div>
          ) : (
            <button className="rounded-full bg-slate-900 px-4 py-2 text-white" onClick={() => setAuth({})}>Logout</button>
          )}
        </header>

        {message ? <div className={bannerClassName}>{message}</div> : null}

        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {!isLoggedIn ? (
            <section className="rounded-2xl bg-white p-5 shadow">
              <h2 className="mb-4 text-lg font-semibold">{mode === "login" ? "Login" : "Register"}</h2>
              <form className="flex flex-col gap-3" onSubmit={submitAuth}>
                {mode === "register" ? (
                  <input className="rounded border px-3 py-2" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                ) : null}
                <input className="rounded border px-3 py-2" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <input className="rounded border px-3 py-2" placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button className="rounded bg-slate-900 px-3 py-2 text-white" disabled={loading}>{loading ? "Working..." : mode === "login" ? "Login" : "Create account"}</button>
              </form>
            </section>
          ) : null}

          <section className="flex flex-col gap-6">
            <div className="rounded-2xl bg-white p-5 shadow">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Available slots</h2>
                <span className="text-sm text-slate-500">{slots.length} total</span>
              </div>
              {slots.length === 0 ? <p className="text-slate-500">No slots available right now.</p> : (
                <div className="grid gap-3">
                  {slots.map((slot) => {
                    const isPending = pendingBookingIds.includes(slot._id);
                    const disabled = slot.availableSeats <= 0 || !isLoggedIn || isPending || loading;
                    return (
                      <div key={slot._id} className="flex flex-wrap items-center justify-between rounded-xl border border-slate-200 p-3">
                        <div>
                          <p className="font-medium">{slot.date} · {slot.startTime} - {slot.endTime}</p>
                          <p className="text-sm text-slate-500">Capacity {slot.capacity} · Remaining {slot.availableSeats}</p>
                        </div>
                        <button disabled={disabled} className="rounded-full bg-emerald-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:bg-slate-300" onClick={() => void bookSlot(slot._id)}>
                          {isPending ? "Working..." : slot.availableSeats <= 0 ? "Full" : "Book"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow">
              <h2 className="mb-4 text-lg font-semibold">My bookings</h2>
              {bookings.length === 0 ? <p className="text-slate-500">No active bookings yet.</p> : (
                <div className="grid gap-3">
                  {bookings.map((booking) => (
                    <div key={booking._id} className="flex flex-wrap items-center justify-between rounded-xl border border-slate-200 p-3">
                      <div>
                        <p className="font-medium">{booking.slot?.date} · {booking.slot?.startTime} - {booking.slot?.endTime}</p>
                        <p className="text-sm text-slate-500">Remaining seats: {booking.slot?.availableSeats}</p>
                      </div>
                      <button className="rounded-full bg-rose-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:bg-slate-300" disabled={loading} onClick={() => void cancelBooking(booking._id)}>Cancel</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
