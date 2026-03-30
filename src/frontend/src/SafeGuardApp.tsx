import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Toaster } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import {
  AlertTriangle,
  Bell,
  Bike,
  Car,
  CheckCircle,
  ChevronLeft,
  Clock,
  MapPin,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  Play,
  Plus,
  Share2,
  Shield,
  ShieldAlert,
  Siren,
  Square,
  Timer,
  Trash2,
  UserCircle,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// ── Types ────────────────────────────────────────────────────────────────────
interface Contact {
  id: string;
  name: string;
  phone: string;
}
interface Booking {
  id: string;
  type: "Bike" | "Auto";
  driver: string;
  eta: string;
  time: string;
}
interface Recording {
  id: string;
  url: string;
  blob: Blob;
  duration: number;
  time: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
const STORAGE_CONTACTS = "sg_contacts";
const STORAGE_BOOKINGS = "sg_bookings";
const STORAGE_SHAKE = "sg_shake_enabled";

const DEFAULT_CONTACTS: Contact[] = [
  { id: "1", name: "Mom", phone: "+91 98765 43210" },
  { id: "2", name: "Dad", phone: "+91 91234 56789" },
  { id: "3", name: "Sister Priya", phone: "+91 99887 76655" },
];

const _MOCK_DRIVERS = [
  "Ramesh K.",
  "Suresh M.",
  "Vijay R.",
  "Arun P.",
  "Karthik S.",
];

function loadContacts(): Contact[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONTACTS);
    return raw ? JSON.parse(raw) : DEFAULT_CONTACTS;
  } catch {
    return DEFAULT_CONTACTS;
  }
}
function saveContacts(c: Contact[]) {
  localStorage.setItem(STORAGE_CONTACTS, JSON.stringify(c));
}
function _loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(STORAGE_BOOKINGS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function _saveBookings(b: Booking[]) {
  localStorage.setItem(STORAGE_BOOKINGS, JSON.stringify(b));
}

function fmt(s: number) {
  const m = String(Math.floor(s / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${m}:${sec}`;
}

function getLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation not supported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(e),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  });
}

// ── Siren Audio (Web Audio API) ─────────────────────────────────────────────
function useSiren() {
  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const lfoGainRef = useRef<GainNode | null>(null);
  const [active, setActive] = useState(false);
  const [volume, setVolume] = useState([0.7]);

  const start = useCallback(() => {
    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const gain = ctx.createGain();
    gain.gain.value = volume[0];
    gainRef.current = gain;
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 800;
    oscRef.current = osc;
    osc.connect(gain);

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 400;
    lfoGainRef.current = lfoGain;
    lfoGain.connect(osc.frequency);

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.8;
    lfoRef.current = lfo;
    lfo.connect(lfoGain);

    lfo.start();
    osc.start();
    setActive(true);
  }, [volume]);

  const stop = useCallback(() => {
    oscRef.current?.stop();
    lfoRef.current?.stop();
    ctxRef.current?.close();
    oscRef.current = null;
    lfoRef.current = null;
    ctxRef.current = null;
    setActive(false);
  }, []);

  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = volume[0];
  }, [volume]);

  useEffect(
    () => () => {
      oscRef.current?.stop();
      lfoRef.current?.stop();
      ctxRef.current?.close();
    },
    [],
  );

  return { active, start, stop, volume, setVolume };
}

// ── Loud Alarm Audio ─────────────────────────────────────────────────────────
function useLoudAlarm() {
  const ctxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [active, setActive] = useState(false);

  const playBurst = useCallback((ctx: AudioContext) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    g.connect(ctx.destination);

    for (const freq of [880, 1760]) {
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = freq;
      osc.connect(g);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  }, []);

  const start = useCallback(() => {
    const ctx = new AudioContext();
    ctxRef.current = ctx;
    playBurst(ctx);
    intervalRef.current = setInterval(() => playBurst(ctx), 500);
    setActive(true);
  }, [playBurst]);

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    ctxRef.current?.close();
    ctxRef.current = null;
    intervalRef.current = null;
    setActive(false);
  }, []);

  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      ctxRef.current?.close();
    },
    [],
  );

  return { active, start, stop };
}

// ── Fake Call Ringer ─────────────────────────────────────────────────────────
function useFakeCallRinger() {
  const ctxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const playRing = useCallback((ctx: AudioContext) => {
    const now = ctx.currentTime;
    [440, 480].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.3, now + 0.05);
      g.gain.setValueAtTime(0.3, now + 0.3);
      g.gain.linearRampToValueAtTime(0, now + 0.4);
      g.gain.setValueAtTime(0, now + 0.5);
      g.gain.linearRampToValueAtTime(0.3, now + 0.55 + i * 0.02);
      g.gain.setValueAtTime(0.3, now + 0.85);
      g.gain.linearRampToValueAtTime(0, now + 0.95);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    });
  }, []);

  const start = useCallback(() => {
    const ctx = new AudioContext();
    ctxRef.current = ctx;
    playRing(ctx);
    intervalRef.current = setInterval(() => {
      if (ctxRef.current) playRing(ctxRef.current);
    }, 3000);
  }, [playRing]);

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    ctxRef.current?.close();
    ctxRef.current = null;
    intervalRef.current = null;
  }, []);

  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      ctxRef.current?.close();
    },
    [],
  );

  return { start, stop };
}

// ── Shake Detection Hook ─────────────────────────────────────────────────────
function useShakeDetection(enabled: boolean, onShake: () => void) {
  const lastValRef = useRef({ x: 0, y: 0, z: 0, time: 0 });
  const onShakeRef = useRef(onShake);
  onShakeRef.current = onShake;

  useEffect(() => {
    if (!enabled) return;
    if (typeof DeviceMotionEvent === "undefined") return;

    const handler = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const now = Date.now();
      const last = lastValRef.current;
      if (now - last.time < 150) return;
      const dx = Math.abs((acc.x ?? 0) - last.x);
      const dy = Math.abs((acc.y ?? 0) - last.y);
      const dz = Math.abs((acc.z ?? 0) - last.z);
      lastValRef.current = {
        x: acc.x ?? 0,
        y: acc.y ?? 0,
        z: acc.z ?? 0,
        time: now,
      };
      if (dx + dy + dz > 25) {
        onShakeRef.current();
      }
    };

    window.addEventListener("devicemotion", handler);
    return () => window.removeEventListener("devicemotion", handler);
  }, [enabled]);
}

// ═══════════════════════════════════════════════════════════════════════════
// Landing Page
// ═══════════════════════════════════════════════════════════════════════════
function LandingPage({ onOpenApp }: { onOpenApp: () => void }) {
  const features = [
    {
      num: "01",
      icon: ShieldAlert,
      title: "One-Tap SOS",
      sub: "Instant alert to family with police lights",
    },
    {
      num: "02",
      icon: Siren,
      title: "Police Siren",
      sub: "Synthesized siren to deter threats",
    },
    {
      num: "03",
      icon: Bell,
      title: "Loud Alarm",
      sub: "120dB sharp alarm to draw attention",
    },
    {
      num: "04",
      icon: Mic,
      title: "Mic Recording",
      sub: "Record and share evidence audio",
    },
    {
      num: "05",
      icon: PhoneIncoming,
      title: "Fake Call",
      sub: "Simulate an incoming call to escape safely",
    },
    {
      num: "06",
      icon: Timer,
      title: "Safe Walk Timer",
      sub: "Auto-SOS if you don't check in on time",
    },
    {
      num: "07",
      icon: Car,
      title: "Emergency Ride",
      sub: "Open ride apps with GPS pre-filled",
    },
    {
      num: "08",
      icon: UserCircle,
      title: "Family Contacts",
      sub: "Instant WhatsApp SOS to your loved ones",
    },
  ];
  const steps = [
    { icon: "🚨", label: "Press SOS" },
    { icon: "📡", label: "Alert Sent" },
    { icon: "👨‍👩‍👧", label: "Contacts Notified" },
    { icon: "🚔", label: "Help Arrives" },
  ];

  return (
    <div
      className="sg-app min-h-screen"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Header */}
      <header className="sg-glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="text-sg-blue" size={28} />
          <span className="text-sg-white font-bold text-xl tracking-tight">
            Emergency Sathi
          </span>
        </div>
        <Button
          onClick={onOpenApp}
          className="bg-sg-blue hover:bg-sg-blue/90 text-white rounded-full px-5 py-2 text-sm font-semibold"
          data-ocid="landing.open_app_button"
        >
          Open App
        </Button>
      </header>

      {/* Hero */}
      <section className="px-6 pt-20 pb-16 text-center max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="inline-flex items-center gap-2 bg-sg-card border border-sg-border rounded-full px-4 py-2 mb-6">
            <span className="w-2 h-2 rounded-full bg-sg-red animate-pulse" />
            <span className="text-sg-muted text-sm">
              Personal Safety Guardian
            </span>
          </div>
          <h1 className="text-sg-white font-black text-5xl md:text-6xl leading-tight mb-6">
            Your Personal
            <br />
            <span className="text-sg-blue">Safety</span> Guardian
          </h1>
          <p className="text-sg-muted text-lg max-w-2xl mx-auto mb-10">
            One tap protection — fake sirens, instant family alerts, mic
            recording, fake calls, safe walk timer, and emergency ride booking —
            all in your pocket.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Button
              onClick={onOpenApp}
              className="bg-sg-red hover:bg-sg-red/90 text-white rounded-full px-8 py-4 text-lg font-bold sg-red-glow"
              data-ocid="hero.open_app_button"
            >
              Launch Emergency Sathi
            </Button>
            <Button
              variant="outline"
              className="border-sg-border text-sg-white hover:bg-sg-card rounded-full px-8 py-4 text-lg"
            >
              Learn More
            </Button>
          </div>
        </motion.div>

        {/* Phone Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3 }}
          className="mt-16 flex justify-center"
        >
          <div className="relative w-[260px] h-[500px] bg-sg-card rounded-[40px] border-2 border-sg-border shadow-2xl overflow-hidden">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-4">
              <div className="text-sg-muted text-xs tracking-widest uppercase">
                Emergency
              </div>
              <div
                className="w-40 h-40 rounded-full bg-sg-red/20 flex items-center justify-center sg-red-glow cursor-pointer"
                style={{ boxShadow: "0 0 40px 15px rgba(255,59,59,0.35)" }}
              >
                <div className="w-32 h-32 rounded-full bg-sg-red flex items-center justify-center">
                  <span className="text-white font-black text-2xl">SOS</span>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-14 h-14 rounded-2xl bg-sg-blue/20 border border-sg-blue/30 flex items-center justify-center">
                  <Siren size={20} className="text-sg-blue" />
                </div>
                <div className="w-14 h-14 rounded-2xl bg-sg-card border border-sg-border flex items-center justify-center">
                  <Mic size={20} className="text-sg-muted" />
                </div>
                <div className="w-14 h-14 rounded-2xl bg-sg-card border border-sg-border flex items-center justify-center">
                  <UserCircle size={20} className="text-sg-muted" />
                </div>
              </div>
            </div>
            {/* Notch */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-20 h-6 bg-sg-bg rounded-full" />
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-6 py-16 max-w-5xl mx-auto">
        <h2 className="text-sg-white font-bold text-3xl text-center mb-12">
          Everything You Need to Stay Safe
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              viewport={{ once: true }}
              className="sg-card rounded-2xl p-6 flex flex-col gap-4 hover:border-sg-blue/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-xl bg-sg-blue/15 flex items-center justify-center">
                  <f.icon size={22} className="text-sg-blue" />
                </div>
                <span className="text-sg-border font-mono text-lg font-bold">
                  {f.num}
                </span>
              </div>
              <div>
                <div className="text-sg-white font-semibold text-lg">
                  {f.title}
                </div>
                <div className="text-sg-muted text-sm mt-1">{f.sub}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it Works */}
      <section className="px-6 py-16 max-w-4xl mx-auto">
        <h2 className="text-sg-white font-bold text-3xl text-center mb-12">
          How It Works
        </h2>
        <div className="flex flex-wrap justify-center gap-4">
          {steps.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.15 }}
              viewport={{ once: true }}
              className="flex flex-col items-center gap-3"
            >
              <div className="w-20 h-20 sg-card rounded-2xl flex items-center justify-center text-3xl">
                {s.icon}
              </div>
              <div className="text-sg-muted text-sm text-center font-medium">
                {s.label}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center">
        <div className="sg-card rounded-3xl p-12 max-w-2xl mx-auto">
          <Shield size={48} className="text-sg-blue mx-auto mb-4" />
          <h2 className="text-sg-white font-bold text-3xl mb-4">
            Stay Protected, Always
          </h2>
          <p className="text-sg-muted mb-8">
            Your safety is one tap away. Launch the app and configure your
            emergency contacts now.
          </p>
          <Button
            onClick={onOpenApp}
            className="bg-sg-blue hover:bg-sg-blue/90 text-white rounded-full px-10 py-4 text-lg font-semibold"
            data-ocid="cta.open_app_button"
          >
            Get Started
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-sg-border text-center">
        <p className="text-sg-muted text-sm">
          © {new Date().getFullYear()} Emergency Sathi. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sg-blue hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </footer>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Police Light
// ═══════════════════════════════════════════════════════════════════════════
function PoliceLight() {
  const [blue, setBlue] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlue((p) => !p), 300);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="w-full h-6 flex">
      <div
        className="flex-1 transition-colors duration-150"
        style={{ background: blue ? "rgba(45,125,255,0.8)" : "transparent" }}
      />
      <div
        className="flex-1 transition-colors duration-150"
        style={{ background: !blue ? "rgba(255,59,59,0.8)" : "transparent" }}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// SOS Tab
// ═══════════════════════════════════════════════════════════════════════════
function SOSTab({
  contacts,
  onSOSActivate,
  onSendWhatsApp,
}: {
  contacts: Contact[];
  onSOSActivate: () => void;
  onSendWhatsApp: (() => void) | null;
}) {
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [shakeEnabled, setShakeEnabled] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_SHAKE) === "true";
    } catch {
      return false;
    }
  });
  const [shakePermission, setShakePermission] = useState<
    "unknown" | "granted" | "denied" | "needs-request"
  >("unknown");
  const [shakeCountdown, setShakeCountdown] = useState<number | null>(null);
  const shakeCountdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shakeTriggeredRef = useRef(false);

  const activate = useCallback(() => {
    setActive(true);
    setStep(0);
    onSOSActivate();
    timerRef.current = setInterval(() => {
      setStep((p) => (p >= 3 ? 3 : p + 1));
    }, 1200);
  }, [onSOSActivate]);

  const cancel = () => {
    setActive(false);
    setStep(0);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const startShakeCountdown = useCallback(() => {
    if (shakeTriggeredRef.current) return;
    shakeTriggeredRef.current = true;
    setShakeCountdown(3);
    let count = 3;
    shakeCountdownRef.current = setInterval(() => {
      count -= 1;
      setShakeCountdown(count);
      if (count <= 0) {
        if (shakeCountdownRef.current) clearInterval(shakeCountdownRef.current);
        setShakeCountdown(null);
        shakeTriggeredRef.current = false;
        activate();
      }
    }, 1000);
  }, [activate]);

  const cancelShakeCountdown = () => {
    if (shakeCountdownRef.current) clearInterval(shakeCountdownRef.current);
    setShakeCountdown(null);
    shakeTriggeredRef.current = false;
  };

  useShakeDetection(
    shakeEnabled && shakePermission === "granted",
    startShakeCountdown,
  );

  const toggleShake = async (val: boolean) => {
    if (val) {
      // Check iOS permission
      if (
        typeof DeviceMotionEvent !== "undefined" &&
        // @ts-ignore
        typeof DeviceMotionEvent.requestPermission === "function"
      ) {
        setShakePermission("needs-request");
        return;
      }
      setShakePermission("granted");
    }
    setShakeEnabled(val);
    localStorage.setItem(STORAGE_SHAKE, val ? "true" : "false");
    if (!val) setShakePermission("unknown");
  };

  const requestMotionPermission = async () => {
    try {
      // @ts-ignore
      const result = await DeviceMotionEvent.requestPermission();
      if (result === "granted") {
        setShakePermission("granted");
        setShakeEnabled(true);
        localStorage.setItem(STORAGE_SHAKE, "true");
      } else {
        setShakePermission("denied");
      }
    } catch {
      setShakePermission("denied");
    }
  };

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (shakeCountdownRef.current) clearInterval(shakeCountdownRef.current);
    },
    [],
  );

  return (
    <div className="flex flex-col items-center justify-between h-full py-8 gap-6">
      {/* Shake countdown overlay */}
      <AnimatePresence>
        {shakeCountdown !== null && (
          <motion.div
            key="shake-countdown"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6"
            style={{ background: "rgba(7,11,18,0.96)" }}
            data-ocid="sos.modal"
          >
            <div className="text-sg-muted text-sm uppercase tracking-widest">
              Shake Detected
            </div>
            <div
              className="text-sg-red font-black"
              style={{ fontSize: "6rem", lineHeight: 1 }}
            >
              {shakeCountdown}
            </div>
            <div className="text-sg-white text-xl font-semibold">
              SOS triggering...
            </div>
            <Button
              onClick={cancelShakeCountdown}
              className="bg-green-600 hover:bg-green-500 text-white rounded-full px-10 py-4 text-lg font-bold mt-4"
              data-ocid="sos.cancel_button"
            >
              Cancel — I'm Safe
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {!active ? (
        <>
          <div className="text-center">
            <div className="text-sg-white font-bold text-2xl mb-2">
              Emergency SOS
            </div>
            <div className="text-sg-muted text-sm">
              Tap the button below to alert family &amp; call 112
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={activate}
            data-ocid="sos.primary_button"
            className="relative w-52 h-52 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: "none", border: "none" }}
          >
            <span
              className="absolute inset-0 rounded-full bg-sg-red/20 animate-ping"
              style={{ animationDuration: "1.5s" }}
            />
            <span
              className="absolute inset-4 rounded-full bg-sg-red/30 animate-ping"
              style={{ animationDuration: "2s" }}
            />
            <span
              className="absolute inset-0 rounded-full bg-sg-red/10 rounded-full"
              style={{ boxShadow: "0 0 60px 20px rgba(255,59,59,0.4)" }}
            />
            <div
              className="relative w-44 h-44 rounded-full bg-sg-red flex flex-col items-center justify-center"
              style={{ boxShadow: "0 0 40px 10px rgba(255,59,59,0.5)" }}
            >
              <span className="text-white font-black text-4xl">SOS</span>
              <span className="text-white/80 text-xs font-semibold tracking-wider mt-1">
                TAP TO ACTIVATE
              </span>
            </div>
          </motion.button>

          <a
            href="tel:112"
            className="flex items-center gap-3 rounded-xl px-5 py-3 font-bold text-white active:scale-95 transition-transform"
            style={{
              background: "rgba(255,59,59,0.18)",
              border: "1.5px solid rgba(255,59,59,0.5)",
            }}
          >
            <Phone size={18} className="text-sg-red" />
            <span className="text-sg-red font-bold text-base">
              Call 112 — Emergency
            </span>
          </a>

          {/* Shake Detection Toggle */}
          <div
            className="w-full sg-card rounded-2xl p-4 flex flex-col gap-3"
            data-ocid="sos.panel"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sg-white text-sm font-semibold">
                  Shake to Trigger SOS
                </div>
                <div className="text-sg-muted text-xs mt-0.5">
                  Shake phone hard to activate emergency
                </div>
              </div>
              <Switch
                checked={shakeEnabled}
                onCheckedChange={toggleShake}
                data-ocid="sos.switch"
              />
            </div>
            {shakeEnabled && shakePermission === "granted" && (
              <div className="flex items-center gap-2 text-green-400 text-xs">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                Shake detection active
              </div>
            )}
            {shakePermission === "needs-request" && (
              <Button
                onClick={requestMotionPermission}
                size="sm"
                className="bg-sg-blue hover:bg-sg-blue/90 text-white rounded-xl text-xs"
                data-ocid="sos.primary_button"
              >
                Enable Shake (Tap to Allow)
              </Button>
            )}
            {shakePermission === "denied" && (
              <div className="text-sg-red text-xs">
                Motion permission denied. Enable in browser settings.
              </div>
            )}
          </div>

          <div className="w-full px-2">
            <div className="text-sg-muted text-xs mb-3 uppercase tracking-wider">
              Will alert
            </div>
            <div className="flex flex-col gap-2">
              {contacts.slice(0, 3).map((c) => (
                <div
                  key={c.id}
                  className="sg-card rounded-xl px-4 py-3 flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-sg-blue/20 flex items-center justify-center">
                    <UserCircle size={16} className="text-sg-blue" />
                  </div>
                  <div>
                    <div className="text-sg-white text-sm font-semibold">
                      {c.name}
                    </div>
                    <div className="text-sg-muted text-xs">{c.phone}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <AnimatePresence>
          <motion.div
            key="sos-active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-between py-10 px-6"
            style={{ background: "rgba(7,11,18,0.97)" }}
            data-ocid="sos.modal"
          >
            {/* Police lights */}
            <div className="w-full flex">
              <PoliceLight />
            </div>

            <div className="flex flex-col items-center gap-4 text-center">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.8 }}
                className="text-sg-red font-black text-4xl tracking-widest"
              >
                SOS ACTIVATED
              </motion.div>
              <div className="text-sg-muted">
                Contacting emergency services...
              </div>

              <div className="w-full flex flex-col gap-2 mt-4">
                {contacts.map((c, i) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: step > i ? 1 : 0.3, x: 0 }}
                    transition={{ delay: i * 0.3 }}
                    className="sg-card rounded-xl px-4 py-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <PhoneCall
                        size={16}
                        className={step > i ? "text-sg-blue" : "text-sg-muted"}
                      />
                      <span className="text-sg-white text-sm">{c.name}</span>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        step > i ? "text-green-400" : "text-sg-muted"
                      }`}
                    >
                      {step > i ? "Notified ✓" : "Pending..."}
                    </span>
                  </motion.div>
                ))}
              </div>

              <a
                href="tel:112"
                className="flex items-center gap-3 rounded-full px-8 py-4 font-bold text-white mt-4 active:scale-95 transition-transform"
                style={{
                  background: "rgba(255,59,59,0.8)",
                  boxShadow: "0 0 24px 4px rgba(255,59,59,0.5)",
                }}
              >
                <Phone size={22} className="text-white" />
                <span className="text-white font-black text-xl">
                  CALL 112 NOW
                </span>
              </a>
              {onSendWhatsApp && (
                <button
                  type="button"
                  onClick={onSendWhatsApp}
                  className="flex items-center gap-3 rounded-full px-8 py-4 font-bold text-white mt-2 active:scale-95 transition-transform"
                  style={{
                    background: "rgba(37,211,102,0.85)",
                    boxShadow: "0 0 20px 4px rgba(37,211,102,0.35)",
                  }}
                >
                  <span className="text-xl">📲</span>
                  <span className="font-black text-lg">Send WhatsApp SOS</span>
                </button>
              )}
            </div>

            <Button
              onClick={cancel}
              variant="outline"
              className="border-sg-border text-sg-white rounded-full px-8 py-3 font-semibold"
              data-ocid="sos.cancel_button"
            >
              Cancel SOS
            </Button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Siren Tab
// ═══════════════════════════════════════════════════════════════════════════
function SirenTab() {
  const { active, start, stop, volume, setVolume } = useSiren();
  const alarm = useLoudAlarm();
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!active && !alarm.active) {
      setFlash(false);
      return;
    }
    const id = setInterval(() => setFlash((p) => !p), 400);
    return () => clearInterval(id);
  }, [active, alarm.active]);

  return (
    <div className="flex flex-col items-center h-full py-8 gap-8">
      {/* Flash lights */}
      <div className="w-full h-8 flex rounded-xl overflow-hidden">
        <div
          className="flex-1 transition-colors duration-100 rounded-l-xl"
          style={{
            background:
              (active || alarm.active) && flash
                ? "rgba(45,125,255,0.85)"
                : "rgba(45,125,255,0.1)",
          }}
        />
        <div
          className="flex-1 transition-colors duration-100 rounded-r-xl"
          style={{
            background:
              (active || alarm.active) && !flash
                ? alarm.active
                  ? "rgba(255,140,0,0.85)"
                  : "rgba(255,59,59,0.85)"
                : alarm.active
                  ? "rgba(255,140,0,0.1)"
                  : "rgba(255,59,59,0.1)",
          }}
        />
      </div>

      <div className="text-center">
        <div className="text-sg-white font-bold text-2xl mb-1">
          Police Siren
        </div>
        <div className="text-sg-muted text-sm">Synthesized deterrent siren</div>
      </div>

      {active && (
        <motion.div
          animate={{ opacity: [1, 0.4, 1] }}
          transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.6 }}
          className="flex items-center gap-2 px-4 py-2 rounded-full"
          style={{
            background: "rgba(255,59,59,0.15)",
            border: "1px solid rgba(255,59,59,0.4)",
          }}
          data-ocid="siren.loading_state"
        >
          <span className="w-2 h-2 rounded-full bg-sg-red" />
          <span className="text-sg-red font-bold text-sm tracking-widest">
            SIREN ACTIVE
          </span>
        </motion.div>
      )}

      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        onClick={active ? stop : start}
        data-ocid="siren.primary_button"
        className="relative w-44 h-44 rounded-full flex items-center justify-center cursor-pointer"
        style={{ background: "none", border: "none" }}
      >
        {active && (
          <span className="absolute inset-0 rounded-full bg-sg-blue/20 animate-ping" />
        )}
        <div
          className="w-40 h-40 rounded-full flex flex-col items-center justify-center transition-all duration-300"
          style={{
            background: active
              ? "rgba(45,125,255,0.9)"
              : "rgba(45,125,255,0.2)",
            border: "2px solid rgba(45,125,255,0.6)",
            boxShadow: active ? "0 0 40px 15px rgba(45,125,255,0.4)" : "none",
          }}
        >
          <Siren size={40} className="text-sg-blue" />
          <span className="text-sg-blue font-bold text-sm mt-2">
            {active ? "STOP" : "ACTIVATE"}
          </span>
        </div>
      </motion.button>

      <div className="w-full px-4">
        <div className="flex items-center justify-between mb-3">
          {volume[0] === 0 ? (
            <VolumeX size={18} className="text-sg-muted" />
          ) : (
            <Volume2 size={18} className="text-sg-blue" />
          )}
          <span className="text-sg-muted text-xs">
            Volume: {Math.round(volume[0] * 100)}%
          </span>
          <Volume2 size={18} className="text-sg-blue" />
        </div>
        <Slider
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onValueChange={setVolume}
          className="w-full"
          data-ocid="siren.toggle"
        />
      </div>

      {/* Loud Alarm Section */}
      <div className="w-full border-t border-sg-border pt-6">
        <div className="text-center mb-4">
          <div className="text-sg-white font-bold text-xl mb-1">Loud Alarm</div>
          <div className="text-sg-muted text-sm">
            Sharp 880Hz burst — draws immediate attention
          </div>
        </div>

        {alarm.active && (
          <motion.div
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.3 }}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-full mb-4"
            style={{
              background: "rgba(255,140,0,0.15)",
              border: "1px solid rgba(255,140,0,0.5)",
            }}
            data-ocid="alarm.loading_state"
          >
            <span className="w-2 h-2 rounded-full bg-orange-400" />
            <span
              className="font-bold text-sm tracking-widest"
              style={{ color: "#ff8c00" }}
            >
              ALARM BLARING
            </span>
          </motion.div>
        )}

        <div className="flex justify-center">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={alarm.active ? alarm.stop : alarm.start}
            data-ocid="alarm.primary_button"
            className="relative w-36 h-36 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: "none", border: "none" }}
          >
            {alarm.active && (
              <span
                className="absolute inset-0 rounded-full animate-ping"
                style={{ background: "rgba(255,140,0,0.25)" }}
              />
            )}
            <div
              className="w-32 h-32 rounded-full flex flex-col items-center justify-center transition-all duration-300"
              style={{
                background: alarm.active
                  ? "rgba(255,140,0,0.9)"
                  : "rgba(255,140,0,0.2)",
                border: "2px solid rgba(255,140,0,0.6)",
                boxShadow: alarm.active
                  ? "0 0 40px 15px rgba(255,140,0,0.4)"
                  : "none",
              }}
            >
              <Bell
                size={32}
                style={{ color: alarm.active ? "#fff" : "#ff8c00" }}
              />
              <span
                className="font-bold text-xs mt-2"
                style={{ color: alarm.active ? "#fff" : "#ff8c00" }}
              >
                {alarm.active ? "STOP" : "ALARM"}
              </span>
            </div>
          </motion.button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Record Tab
// ═══════════════════════════════════════════════════════════════════════════
const SUPPORTED_MIME = (() => {
  const types = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "",
  ];
  return types.find((t) => !t || MediaRecorder.isTypeSupported(t)) ?? "";
})();

const WAVE_COUNT = 20;
const WAVE_IDS = Array.from({ length: WAVE_COUNT }, (_, i) => `w${i}`);

function RecordTab() {
  const [recording, setRecording] = useState(false);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [waveHeights, setWaveHeights] = useState<number[]>(
    Array(WAVE_COUNT).fill(8),
  );
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const waveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startTimeRef = useRef<number>(0);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = SUPPORTED_MIME
        ? new MediaRecorder(stream, { mimeType: SUPPORTED_MIME })
        : new MediaRecorder(stream);
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mr.mimeType || "audio/webm",
        });
        const url = URL.createObjectURL(blob);
        const duration = Math.round((Date.now() - startTimeRef.current) / 1000);
        const rec: Recording = {
          id: Date.now().toString(),
          url,
          blob,
          duration,
          time: new Date().toLocaleTimeString(),
        };
        setRecordings((p) => [rec, ...p]);
        for (const t of stream.getTracks()) t.stop();
      };
      mr.start();
      startTimeRef.current = Date.now();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      waveRef.current = setInterval(() => {
        setWaveHeights(
          Array.from({ length: WAVE_COUNT }, () => 4 + Math.random() * 36),
        );
      }, 100);
    } catch {
      toast.error("Microphone access denied");
    }
  };

  const stopRec = () => {
    mediaRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    if (waveRef.current) clearInterval(waveRef.current);
    setRecording(false);
    setWaveHeights(Array(WAVE_COUNT).fill(8));
  };

  const playRecording = (r: Recording) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (playingId === r.id) {
      setPlayingId(null);
      return;
    }
    const audio = new Audio(r.url);
    audioRef.current = audio;
    audio.play();
    setPlayingId(r.id);
    audio.onended = () => setPlayingId(null);
  };

  const deleteRec = (id: string) => {
    setRecordings((p) => {
      const rec = p.find((r) => r.id === id);
      if (rec) URL.revokeObjectURL(rec.url);
      return p.filter((r) => r.id !== id);
    });
  };

  const shareRecording = async (r: Recording) => {
    const msg = encodeURIComponent(
      "🚨 SOS EMERGENCY! I need help! I am sending you an audio recording of the situation. Please call me immediately and contact police (112).",
    );
    if (navigator.share) {
      try {
        const ext = r.blob.type.includes("mp4")
          ? "mp4"
          : r.blob.type.includes("ogg")
            ? "ogg"
            : "webm";
        const file = new File([r.blob], `sos-recording.${ext}`, {
          type: r.blob.type,
        });
        await navigator.share({
          title: "SOS Emergency Audio",
          text: "🚨 SOS EMERGENCY — Audio Recording",
          files: navigator.canShare?.({ files: [file] }) ? [file] : undefined,
        });
        return;
      } catch {
        // fallthrough
      }
    }
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  useEffect(
    () => () => {
      mediaRef.current?.stop();
      audioRef.current?.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      if (waveRef.current) clearInterval(waveRef.current);
    },
    [],
  );

  return (
    <div className="flex flex-col items-center h-full py-6 gap-6">
      <div className="text-center">
        <div className="text-sg-white font-bold text-2xl mb-1">
          Voice Recorder
        </div>
        <div className="text-sg-muted text-sm">
          Record evidence audio, share via WhatsApp
        </div>
      </div>

      {/* Waveform */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-end gap-1 h-12">
          {waveHeights.map((h, i) => (
            <motion.div
              key={WAVE_IDS[i]}
              animate={{ height: h }}
              transition={{ duration: 0.08 }}
              className="w-2 rounded-full"
              style={{
                background: recording
                  ? "rgba(45,125,255,0.8)"
                  : "rgba(163,175,194,0.3)",
              }}
            />
          ))}
        </div>
        {recording && (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sg-red animate-pulse" />
            <span className="text-sg-red font-mono font-bold text-xl">
              {fmt(seconds)}
            </span>
          </div>
        )}
      </div>

      <Button
        onClick={recording ? stopRec : startRec}
        className={`rounded-full py-4 text-lg font-bold ${
          recording
            ? "bg-sg-red hover:bg-sg-red/90"
            : "bg-sg-blue hover:bg-sg-blue/90"
        } text-white`}
        data-ocid="record.primary_button"
      >
        {recording ? (
          <>
            <Square size={18} className="mr-2" />
            Stop Recording
          </>
        ) : (
          <>
            <Mic size={18} className="mr-2" />
            Start Recording
          </>
        )}
      </Button>

      {/* SOS Share Banner */}
      <div className="sg-card rounded-xl p-4 border border-sg-red/30 bg-sg-red/10">
        <p className="text-sg-red text-sm font-semibold mb-1">
          📢 How to send SOS Audio
        </p>
        <p className="text-sg-muted text-xs leading-relaxed">
          After recording, tap the{" "}
          <span className="text-sg-red font-bold">🔴 Send SOS</span> button on
          your recording to share the audio with police (112) and your family
          via WhatsApp or messaging apps.
        </p>
      </div>

      {/* Saved recordings */}
      <div className="w-full">
        <div className="text-sg-muted text-xs uppercase tracking-wider mb-3">
          Saved Recordings ({recordings.length})
        </div>
        {recordings.length === 0 ? (
          <div
            className="sg-card rounded-xl p-6 text-center"
            data-ocid="record.empty_state"
          >
            <MicOff size={24} className="text-sg-muted mx-auto mb-2" />
            <p className="text-sg-muted text-sm">No recordings yet</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recordings.map((r, i) => (
              <div
                key={r.id}
                className="sg-card rounded-xl px-4 py-3 flex items-center gap-3"
                data-ocid={`record.item.${i + 1}`}
              >
                <button
                  type="button"
                  onClick={() => playRecording(r)}
                  className="w-10 h-10 rounded-full bg-sg-blue/20 flex items-center justify-center flex-shrink-0"
                  data-ocid={`record.toggle.${i + 1}`}
                >
                  {playingId === r.id ? (
                    <Square size={14} className="text-sg-blue" />
                  ) : (
                    <Play size={14} className="text-sg-blue" />
                  )}
                </button>
                <div className="flex-1">
                  <div className="text-sg-white text-sm font-medium">
                    Recording {recordings.length - i}
                  </div>
                  <div className="text-sg-muted text-xs">
                    {fmt(r.duration)} • {r.time}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => shareRecording(r)}
                  className="text-sg-muted hover:text-sg-red transition-colors"
                  title="Send SOS Alert to Police & Family"
                  data-ocid={`record.secondary_button.${i + 1}`}
                >
                  <Share2 size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => deleteRec(r.id)}
                  className="text-sg-muted hover:text-sg-red transition-colors"
                  data-ocid={`record.delete_button.${i + 1}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Contacts Tab
// ═══════════════════════════════════════════════════════════════════════════
function ContactsTab({
  contacts,
  setContacts,
}: { contacts: Contact[]; setContacts: (c: Contact[]) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const add = () => {
    if (!name.trim() || !phone.trim()) return;
    const updated = [
      ...contacts,
      { id: Date.now().toString(), name: name.trim(), phone: phone.trim() },
    ];
    setContacts(updated);
    saveContacts(updated);
    setName("");
    setPhone("");
    toast.success(`${name} added to emergency contacts`);
  };

  const remove = (id: string) => {
    const updated = contacts.filter((c) => c.id !== id);
    setContacts(updated);
    saveContacts(updated);
  };

  const testAlert = (c: Contact) => {
    toast.success(`Alert sent to ${c.name}`, { description: c.phone });
  };

  const sendImSafe = () => {
    const msg = encodeURIComponent(
      "✅ I have reached safely! No need to worry. — Emergency Sathi",
    );
    const first = contacts[0];
    const phone = first ? first.phone.replace(/[^0-9+]/g, "") : "";
    const url = phone
      ? `https://wa.me/${phone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(url, "_blank");
    toast.success("\u2705 I'm Safe message opened in WhatsApp!", {
      description: first ? `Sending to ${first.name}` : "No contact saved",
    });
  };

  return (
    <div className="flex flex-col h-full py-6 gap-6">
      <div className="text-center">
        <div className="text-sg-white font-bold text-2xl mb-1">
          Family Contacts
        </div>
        <div className="text-sg-muted text-sm">
          Manage your emergency contact list
        </div>
      </div>

      {/* I'm Safe Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={sendImSafe}
        data-ocid="contacts.primary_button"
        className="w-full rounded-2xl py-4 flex items-center justify-center gap-3 font-bold text-white text-lg transition-all"
        style={{
          background: "rgba(74,222,128,0.15)",
          border: "2px solid rgba(74,222,128,0.5)",
          boxShadow: "0 0 20px 2px rgba(74,222,128,0.12)",
        }}
      >
        <CheckCircle size={22} className="text-green-400" />
        <span className="text-green-400">I'm Safe ✓</span>
      </motion.button>

      {/* Add contact form */}
      <div className="sg-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="text-sg-white text-sm font-semibold">Add Contact</div>
        <Input
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-sg-bg border-sg-border text-sg-white placeholder:text-sg-muted rounded-xl"
          data-ocid="contacts.input"
        />
        <Input
          placeholder="Phone number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="bg-sg-bg border-sg-border text-sg-white placeholder:text-sg-muted rounded-xl"
          onKeyDown={(e) => e.key === "Enter" && add()}
          data-ocid="contacts.input"
        />
        <Button
          onClick={add}
          className="bg-sg-blue hover:bg-sg-blue/90 text-white rounded-xl font-semibold"
          data-ocid="contacts.submit_button"
        >
          <Plus size={16} className="mr-2" />
          Add Contact
        </Button>
      </div>

      {/* Contact list */}
      <div>
        <div className="text-sg-muted text-xs uppercase tracking-wider mb-3">
          Emergency Contacts ({contacts.length})
        </div>
        {contacts.length === 0 ? (
          <div
            className="sg-card rounded-xl p-6 text-center"
            data-ocid="contacts.empty_state"
          >
            <UserCircle size={24} className="text-sg-muted mx-auto mb-2" />
            <p className="text-sg-muted text-sm">No contacts added yet</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {contacts.map((c, i) => (
              <div
                key={c.id}
                className="sg-card rounded-xl px-4 py-3 flex items-center gap-3"
                data-ocid={`contacts.item.${i + 1}`}
              >
                <div className="w-10 h-10 rounded-full bg-sg-blue/15 flex items-center justify-center flex-shrink-0">
                  <UserCircle size={20} className="text-sg-blue" />
                </div>
                <div className="flex-1">
                  <div className="text-sg-white text-sm font-semibold">
                    {c.name}
                  </div>
                  <div className="text-sg-muted text-xs">{c.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={() => testAlert(c)}
                  className="text-sg-blue text-xs font-semibold hover:underline"
                  data-ocid={`contacts.secondary_button.${i + 1}`}
                >
                  Test
                </button>
                <button
                  type="button"
                  onClick={() => remove(c.id)}
                  className="text-sg-muted hover:text-sg-red transition-colors ml-2"
                  data-ocid={`contacts.delete_button.${i + 1}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Vehicles Tab
// ═══════════════════════════════════════════════════════════════════════════
function VehiclesTab() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchLocation = () => {
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoLoading(false);
      },
      (err) => {
        setGeoError(err.message || "Unable to get location");
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional on-mount call
  useEffect(() => {
    fetchLocation();
  }, []);

  const emergencyMsg = coords
    ? `🚨 EMERGENCY SOS: I need immediate help! My current location: https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)} — Please come URGENTLY. This is a safety emergency.`
    : "🚨 EMERGENCY SOS: I need immediate help! Please come URGENTLY. This is a safety emergency.";

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(emergencyMsg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const openRideApp = (appScheme: string, webUrl: string) => {
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = appScheme;
    document.body.appendChild(iframe);
    setTimeout(() => {
      if (document.body.contains(iframe)) document.body.removeChild(iframe);
    }, 500);
    setTimeout(() => {
      window.open(webUrl, "_blank");
    }, 300);
  };

  const rideApps = coords
    ? [
        {
          name: "Uber",
          bg: "#000000",
          text: "#ffffff",
          scheme: `uber://?action=setPickup&pickup[latitude]=${coords.lat}&pickup[longitude]=${coords.lng}`,
          web: `https://m.uber.com/ul/?pickup[latitude]=${coords.lat}&pickup[longitude]=${coords.lng}&pickup[nickname]=My+Location`,
        },
        {
          name: "Ola",
          bg: "#3db54a",
          text: "#ffffff",
          scheme: `olacabs://app/launch?lat=${coords.lat}&lng=${coords.lng}`,
          web: `https://book.olacabs.com/?pickup_lat=${coords.lat}&pickup_lng=${coords.lng}`,
        },
        {
          name: "Rapido",
          bg: "#FFCC00",
          text: "#000000",
          scheme: "",
          web: "https://rapido.bike",
        },
        {
          name: "InDrive",
          bg: "#1a1a1a",
          text: "#4ade80",
          scheme: "",
          web: "https://indriver.com",
        },
      ]
    : [
        {
          name: "Uber",
          bg: "#000000",
          text: "#ffffff",
          scheme: "",
          web: "https://m.uber.com",
        },
        {
          name: "Ola",
          bg: "#3db54a",
          text: "#ffffff",
          scheme: "",
          web: "https://book.olacabs.com",
        },
        {
          name: "Rapido",
          bg: "#FFCC00",
          text: "#000000",
          scheme: "",
          web: "https://rapido.bike",
        },
        {
          name: "InDrive",
          bg: "#1a1a1a",
          text: "#4ade80",
          scheme: "",
          web: "https://indriver.com",
        },
      ];

  return (
    <div className="flex flex-col h-full py-6 gap-6">
      <div className="text-center">
        <div className="text-sg-white font-bold text-2xl mb-1">
          Emergency Ride
        </div>
        <div className="text-sg-muted text-sm">
          Open a ride app with your location
        </div>
      </div>

      {/* Location status card */}
      <div
        className="rounded-2xl p-4 flex items-center justify-between gap-3"
        style={{
          background: geoLoading
            ? "rgba(163,175,194,0.08)"
            : coords
              ? "rgba(74,222,128,0.1)"
              : "rgba(239,68,68,0.1)",
          border: `1px solid ${
            geoLoading
              ? "rgba(163,175,194,0.2)"
              : coords
                ? "rgba(74,222,128,0.3)"
                : "rgba(239,68,68,0.3)"
          }`,
        }}
        data-ocid="vehicles.card"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <MapPin
            size={20}
            className={
              geoLoading
                ? "text-sg-muted"
                : coords
                  ? "text-green-400"
                  : "text-red-400"
            }
          />
          <div className="min-w-0">
            {geoLoading ? (
              <div
                className="text-sg-muted text-sm"
                data-ocid="vehicles.loading_state"
              >
                Getting your location...
              </div>
            ) : coords ? (
              <>
                <div className="text-green-400 text-sm font-semibold">
                  Location acquired
                </div>
                <div className="text-sg-muted text-xs truncate">
                  {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </div>
              </>
            ) : (
              <div
                className="text-red-400 text-sm"
                data-ocid="vehicles.error_state"
              >
                {geoError || "Location unavailable"}
              </div>
            )}
          </div>
        </div>
        <Button
          size="sm"
          onClick={fetchLocation}
          disabled={geoLoading}
          className="bg-sg-card hover:bg-sg-border text-sg-white rounded-xl text-xs shrink-0"
          data-ocid="vehicles.secondary_button"
        >
          {geoLoading ? "..." : "Refresh"}
        </Button>
      </div>

      {/* Copyable emergency message */}
      <div
        className="rounded-2xl p-4 flex flex-col gap-3"
        style={{
          background: "rgba(45,125,255,0.08)",
          border: "1px solid rgba(45,125,255,0.25)",
        }}
      >
        <div className="text-sg-blue text-xs font-semibold uppercase tracking-wider">
          Emergency Message
        </div>
        <p className="text-sg-white text-sm leading-relaxed">{emergencyMsg}</p>
        <Button
          onClick={copyMessage}
          className={`rounded-xl text-sm font-semibold transition-all ${
            copied
              ? "bg-green-500 hover:bg-green-500 text-white"
              : "bg-sg-blue hover:bg-sg-blue/90 text-white"
          }`}
          data-ocid="vehicles.primary_button"
        >
          {copied ? "✓ Copied!" : "Copy Message"}
        </Button>
      </div>

      {/* Ride app buttons grid */}
      <div>
        <div className="text-sg-muted text-xs uppercase tracking-wider mb-3">
          Open Ride App
        </div>
        <div className="grid grid-cols-2 gap-3">
          {rideApps.map((app, i) => (
            <motion.button
              key={app.name}
              whileTap={{ scale: 0.96 }}
              onClick={() => openRideApp(app.scheme, app.web)}
              className="rounded-2xl p-4 flex flex-col items-center gap-2 text-center transition-opacity hover:opacity-90 active:opacity-75"
              style={{ background: app.bg, color: app.text }}
              data-ocid={`vehicles.item.${i + 1}`}
            >
              <Car size={24} />
              <div className="font-bold text-sm">{app.name}</div>
              {coords && (
                <div className="text-xs opacity-70">With your location</div>
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* View on Google Maps */}
      {coords && (
        <Button
          onClick={() =>
            window.open(
              `https://maps.google.com/?q=${coords.lat},${coords.lng}`,
              "_blank",
            )
          }
          className="bg-sg-card hover:bg-sg-border text-sg-white rounded-xl flex items-center gap-2"
          data-ocid="vehicles.open_modal_button"
        >
          <MapPin size={16} />
          View on Google Maps
        </Button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Fake Call Tab
// ═══════════════════════════════════════════════════════════════════════════
type CallState = "idle" | "ringing" | "oncall";

function FakeCallTab() {
  const [callState, setCallState] = useState<CallState>("idle");
  const [caller, setCaller] = useState<"Mom" | "Police" | "Friend">("Mom");
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const ringer = useFakeCallRinger();
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCall = () => {
    setCallState("ringing");
    ringer.start();
  };

  const acceptCall = () => {
    ringer.stop();
    setCallState("oncall");
    setCallSeconds(0);
    callTimerRef.current = setInterval(
      () => setCallSeconds((s) => s + 1),
      1000,
    );
  };

  const endCall = () => {
    ringer.stop();
    if (callTimerRef.current) clearInterval(callTimerRef.current);
    setCallState("idle");
    setCallSeconds(0);
    setMuted(false);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: cleanup only
  useEffect(
    () => () => {
      ringer.stop();
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    },
    [],
  );

  const callerInfo = {
    Mom: { name: "Mom", number: "+91 98765 43210", emoji: "👩" },
    Police: { name: "Police HQ", number: "112", emoji: "🚔" },
    Friend: { name: "Best Friend", number: "+91 99001 23456", emoji: "👤" },
  }[caller];

  return (
    <div className="flex flex-col items-center h-full py-8 gap-8">
      <div className="text-center">
        <div className="text-sg-white font-bold text-2xl mb-1">Fake Call</div>
        <div className="text-sg-muted text-sm">
          Simulate an incoming call to escape a situation
        </div>
      </div>

      {callState === "idle" && (
        <>
          {/* Caller selector */}
          <div className="w-full sg-card rounded-2xl p-4 flex flex-col gap-3">
            <div className="text-sg-white text-sm font-semibold mb-1">
              Caller Name
            </div>
            <div className="flex gap-2">
              {(["Mom", "Police", "Friend"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCaller(c)}
                  data-ocid={"fakecall.toggle"}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                    caller === c
                      ? "bg-sg-blue text-white"
                      : "bg-sg-bg text-sg-muted border border-sg-border"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="text-sg-muted text-sm">
              Incoming call will be from
            </div>
            <div className="text-sg-white font-bold text-3xl">
              {callerInfo.emoji} {callerInfo.name}
            </div>
            <div className="text-sg-muted">{callerInfo.number}</div>
          </div>

          <Button
            onClick={startCall}
            className="bg-green-600 hover:bg-green-500 text-white rounded-full px-10 py-5 text-xl font-bold"
            data-ocid="fakecall.primary_button"
          >
            <PhoneIncoming size={22} className="mr-3" />
            Simulate Call
          </Button>
        </>
      )}

      {callState === "ringing" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between py-16 px-8"
          style={{ background: "#0a0e1a" }}
          data-ocid="fakecall.modal"
        >
          <div className="text-center">
            <div className="text-sg-muted text-sm tracking-widest uppercase mb-2">
              Incoming Call
            </div>
            <div className="text-sg-white font-black text-5xl mb-2">
              {callerInfo.emoji}
            </div>
            <div className="text-sg-white font-bold text-3xl">
              {callerInfo.name}
            </div>
            <div className="text-sg-muted mt-2">{callerInfo.number}</div>
          </div>

          {/* Pulsing ring */}
          <div className="relative flex items-center justify-center">
            <span
              className="absolute w-48 h-48 rounded-full animate-ping"
              style={{
                background: "rgba(74,222,128,0.15)",
                animationDuration: "1.5s",
              }}
            />
            <span
              className="absolute w-36 h-36 rounded-full animate-ping"
              style={{
                background: "rgba(74,222,128,0.2)",
                animationDuration: "1s",
              }}
            />
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center"
              style={{
                background: "rgba(74,222,128,0.15)",
                border: "2px solid rgba(74,222,128,0.4)",
              }}
            >
              <Phone size={40} className="text-green-400" />
            </div>
          </div>

          <div className="flex gap-16">
            {/* Decline */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={endCall}
                data-ocid="fakecall.cancel_button"
                className="w-20 h-20 rounded-full flex items-center justify-center active:scale-95 transition-transform"
                style={{ background: "rgba(255,59,59,0.9)" }}
              >
                <PhoneMissed size={32} className="text-white" />
              </button>
              <span className="text-sg-muted text-xs">Decline</span>
            </div>
            {/* Accept */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={acceptCall}
                data-ocid="fakecall.confirm_button"
                className="w-20 h-20 rounded-full flex items-center justify-center active:scale-95 transition-transform"
                style={{ background: "rgba(74,222,128,0.9)" }}
              >
                <Phone size={32} className="text-white" />
              </button>
              <span className="text-sg-muted text-xs">Accept</span>
            </div>
          </div>
        </motion.div>
      )}

      {callState === "oncall" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between py-16 px-8"
          style={{ background: "#0a1a10" }}
          data-ocid="fakecall.modal"
        >
          <div className="text-center">
            <div className="text-green-400 text-sm tracking-widest uppercase mb-2">
              On Call
            </div>
            <div className="text-sg-white font-black text-5xl mb-2">
              {callerInfo.emoji}
            </div>
            <div className="text-sg-white font-bold text-3xl">
              {callerInfo.name}
            </div>
            <div className="text-green-400 font-mono mt-3 text-xl">
              {fmt(callSeconds)}
            </div>
          </div>

          <div
            className="w-24 h-24 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(74,222,128,0.15)",
              border: "2px solid rgba(74,222,128,0.4)",
            }}
          >
            <Phone size={40} className="text-green-400" />
          </div>

          <div className="flex gap-12 items-center">
            {/* Mute */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                data-ocid="fakecall.toggle"
                className="w-16 h-16 rounded-full flex items-center justify-center transition-all"
                style={{
                  background: muted
                    ? "rgba(163,175,194,0.3)"
                    : "rgba(163,175,194,0.1)",
                  border: "1px solid rgba(163,175,194,0.3)",
                }}
              >
                {muted ? (
                  <MicOff size={22} className="text-sg-muted" />
                ) : (
                  <Mic size={22} className="text-sg-white" />
                )}
              </button>
              <span className="text-sg-muted text-xs">
                {muted ? "Unmute" : "Mute"}
              </span>
            </div>
            {/* End Call */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={endCall}
                data-ocid="fakecall.delete_button"
                className="w-20 h-20 rounded-full flex items-center justify-center active:scale-95 transition-transform"
                style={{ background: "rgba(255,59,59,0.9)" }}
              >
                <PhoneMissed size={32} className="text-white" />
              </button>
              <span className="text-sg-muted text-xs">End Call</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Safe Walk Tab
// ═══════════════════════════════════════════════════════════════════════════
function SafeWalkTab({ onSOSActivate }: { onSOSActivate: () => void }) {
  const [active, setActive] = useState(false);
  const [minutes, setMinutes] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [finalWarning, setFinalWarning] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onSOSRef = useRef(onSOSActivate);
  onSOSRef.current = onSOSActivate;

  const presets = [5, 10, 15, 30, 60];

  const startWalk = () => {
    const totalSecs = minutes * 60;
    setSecondsLeft(totalSecs);
    setFinalWarning(false);
    setActive(true);
    let remaining = totalSecs;
    timerRef.current = setInterval(() => {
      remaining -= 1;
      setSecondsLeft(remaining);
      if (remaining <= 10 && remaining > 0) {
        setFinalWarning(true);
      }
      if (remaining <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        setActive(false);
        setFinalWarning(false);
        onSOSRef.current();
      }
    }, 1000);
  };

  const cancelWalk = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActive(false);
    setFinalWarning(false);
    setSecondsLeft(0);
    toast.success("\u2705 Safe walk cancelled — glad you're safe!");
  };

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  const progress = active
    ? ((minutes * 60 - secondsLeft) / (minutes * 60)) * 100
    : 0;

  return (
    <div className="flex flex-col items-center h-full py-8 gap-6">
      <div className="text-center">
        <div className="text-sg-white font-bold text-2xl mb-1">Safe Walk</div>
        <div className="text-sg-muted text-sm">
          Set a timer — if you don't cancel, SOS triggers automatically
        </div>
      </div>

      {!active ? (
        <>
          <div className="w-full sg-card rounded-2xl p-5 flex flex-col gap-4">
            <div className="text-sg-white text-sm font-semibold">
              Set Walk Duration
            </div>
            {/* Presets */}
            <div className="flex gap-2 flex-wrap">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setMinutes(p)}
                  data-ocid="safewalk.toggle"
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    minutes === p
                      ? "bg-sg-blue text-white"
                      : "bg-sg-bg text-sg-muted border border-sg-border hover:border-sg-blue/40"
                  }`}
                >
                  {p}m
                </button>
              ))}
            </div>
            {/* Custom */}
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Custom (mins)"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                className="bg-sg-bg border-sg-border text-sg-white placeholder:text-sg-muted rounded-xl"
                data-ocid="safewalk.input"
              />
              <Button
                onClick={() => {
                  const v = Number.parseInt(customInput);
                  if (v > 0) {
                    setMinutes(v);
                    setCustomInput("");
                  }
                }}
                className="bg-sg-card border border-sg-border text-sg-white rounded-xl hover:bg-sg-border"
                data-ocid="safewalk.secondary_button"
              >
                Set
              </Button>
            </div>
          </div>

          <div className="text-center">
            <div className="text-sg-white font-bold text-5xl">
              {fmt(minutes * 60)}
            </div>
            <div className="text-sg-muted text-sm mt-1">
              SOS triggers if not cancelled in {minutes} minute
              {minutes !== 1 ? "s" : ""}
            </div>
          </div>

          <Button
            onClick={startWalk}
            className="bg-sg-blue hover:bg-sg-blue/90 text-white rounded-full px-12 py-5 text-xl font-bold"
            data-ocid="safewalk.primary_button"
          >
            <Timer size={22} className="mr-3" />
            Start Safe Walk
          </Button>
        </>
      ) : (
        <>
          {/* Countdown circle */}
          <div className="relative flex items-center justify-center">
            <svg
              width="220"
              height="220"
              className="-rotate-90"
              role="img"
              aria-label="Safe walk countdown timer"
            >
              <title>Countdown</title>
              <circle
                cx="110"
                cy="110"
                r="100"
                fill="none"
                stroke="rgba(45,125,255,0.15)"
                strokeWidth="8"
              />
              <circle
                cx="110"
                cy="110"
                r="100"
                fill="none"
                stroke={
                  finalWarning ? "rgba(255,59,59,0.8)" : "rgba(45,125,255,0.8)"
                }
                strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 100}`}
                strokeDashoffset={`${2 * Math.PI * 100 * (1 - progress / 100)}`}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <div
                className={`font-black text-4xl font-mono ${
                  finalWarning ? "text-sg-red" : "text-sg-white"
                }`}
              >
                {fmt(secondsLeft)}
              </div>
              <div className="text-sg-muted text-xs mt-1">remaining</div>
            </div>
          </div>

          {finalWarning && (
            <motion.div
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.5 }}
              className="text-center px-4 py-3 rounded-2xl"
              style={{
                background: "rgba(255,59,59,0.15)",
                border: "1px solid rgba(255,59,59,0.5)",
              }}
              data-ocid="safewalk.error_state"
            >
              <div className="text-sg-red font-bold">
                ⚠️ Triggering SOS in {secondsLeft}s...
              </div>
              <div className="text-sg-muted text-xs mt-1">
                Tap below to cancel if you're safe!
              </div>
            </motion.div>
          )}

          <Button
            onClick={cancelWalk}
            className="bg-green-600 hover:bg-green-500 text-white rounded-full px-10 py-5 text-xl font-bold"
            data-ocid="safewalk.cancel_button"
          >
            <CheckCircle size={22} className="mr-3" />
            Cancel — I'm Safe ✓
          </Button>

          <div className="text-sg-muted text-xs text-center">
            SOS will auto-trigger when timer reaches zero
          </div>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// App Screen (bottom nav)
// ═══════════════════════════════════════════════════════════════════════════
type TabId =
  | "sos"
  | "siren"
  | "record"
  | "contacts"
  | "vehicles"
  | "fakecall"
  | "safewalk";

function AppScreen({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<TabId>("sos");
  const [contacts, setContacts] = useState<Contact[]>(loadContacts);
  const whatsappUrlRef = useRef<string>("");

  const handleSOSActivate = useCallback(() => {
    // Pre-fetch location and build WhatsApp URL, then show actionable toast
    setTimeout(async () => {
      const first = contacts[0];
      const phone = first ? first.phone.replace(/[^0-9+]/g, "") : "";
      try {
        const coords = await getLocation();
        const msg = encodeURIComponent(
          `🚨 SOS EMERGENCY! I need help! My location: https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)} — Please call me immediately!`,
        );
        whatsappUrlRef.current = phone
          ? `https://wa.me/${phone}?text=${msg}`
          : `https://wa.me/?text=${msg}`;
      } catch {
        const msg = encodeURIComponent(
          "🚨 SOS EMERGENCY! I need help! Please call me immediately!",
        );
        whatsappUrlRef.current = phone
          ? `https://wa.me/${phone}?text=${msg}`
          : `https://wa.me/?text=${msg}`;
      }
      toast("🚨 SOS Activated!", {
        description: "Tap below to send WhatsApp alert to your contact",
        action: {
          label: "Send WhatsApp SOS",
          onClick: () => window.open(whatsappUrlRef.current, "_blank"),
        },
        duration: 15000,
      });
    }, 2000);
  }, [contacts]);

  const tabs: { id: TabId; icon: React.ElementType; label: string }[] = [
    { id: "sos", icon: ShieldAlert, label: "SOS" },
    { id: "siren", icon: Siren, label: "Siren" },
    { id: "record", icon: Mic, label: "Record" },
    { id: "fakecall", icon: PhoneIncoming, label: "FakeCall" },
    { id: "safewalk", icon: Timer, label: "SafeWalk" },
    { id: "contacts", icon: UserCircle, label: "Contacts" },
    { id: "vehicles", icon: Car, label: "Vehicles" },
  ];

  return (
    <div
      className="sg-app flex flex-col h-screen"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* App header */}
      <header className="sg-glass px-4 py-3 flex items-center justify-between flex-shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="text-sg-muted hover:text-sg-white transition-colors"
          data-ocid="app.link"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="flex items-center gap-2">
          <Shield size={20} className="text-sg-blue" />
          <span className="text-sg-white font-bold">Emergency Sathi</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-400" />
          <span className="text-green-400 text-xs">Protected</span>
        </div>
      </header>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-4 pb-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {tab === "sos" && (
              <SOSTab
                contacts={contacts}
                onSOSActivate={handleSOSActivate}
                onSendWhatsApp={
                  whatsappUrlRef.current
                    ? () => window.open(whatsappUrlRef.current, "_blank")
                    : null
                }
              />
            )}
            {tab === "siren" && <SirenTab />}
            {tab === "record" && <RecordTab />}
            {tab === "fakecall" && <FakeCallTab />}
            {tab === "safewalk" && (
              <SafeWalkTab onSOSActivate={handleSOSActivate} />
            )}
            {tab === "contacts" && (
              <ContactsTab contacts={contacts} setContacts={setContacts} />
            )}
            {tab === "vehicles" && <VehiclesTab />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom nav — scrollable for 7 tabs */}
      <nav
        className="sg-glass flex-shrink-0 border-t border-sg-border overflow-x-auto [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none" }}
      >
        <div className="flex min-w-max">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              data-ocid={`app.${t.id}.tab`}
              className={`flex flex-col items-center py-3 px-4 gap-1 transition-colors min-w-[4.5rem] ${
                tab === t.id
                  ? "text-sg-blue"
                  : "text-sg-muted hover:text-sg-white"
              }`}
            >
              <t.icon size={20} />
              <span className="text-[9px] font-medium whitespace-nowrap">
                {t.label}
              </span>
              {tab === t.id && (
                <span className="w-1 h-1 rounded-full bg-sg-blue" />
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Root
// ═══════════════════════════════════════════════════════════════════════════
export default function SafeGuardApp() {
  const [showApp, setShowApp] = useState(false);

  return (
    <>
      <Toaster />
      {showApp ? (
        <AppScreen onBack={() => setShowApp(false)} />
      ) : (
        <LandingPage onOpenApp={() => setShowApp(true)} />
      )}
    </>
  );
}
