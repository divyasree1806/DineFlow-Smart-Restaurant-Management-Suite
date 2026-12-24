import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Loader2,
  Server,
} from "lucide-react";
import api from "../services/api.js";

function SystemStatusPage() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const checkBackend = async () => {
      try {
        const { data } = await api.get("/health");
        if (active) {
          setHealth(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to reach backend API.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    checkBackend();
    return () => {
      active = false;
    };
  }, []);

  const dbConnected = health?.database?.state === "connected";

  return (
    <div className="min-h-[80vh] bg-charcoal-950 text-white flex items-center justify-center px-4 pt-28 pb-16">
      <div className="max-w-xl w-full bg-charcoal-900 border border-charcoal-700 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide text-gold-400">
              System Health Status
            </h1>
            <p className="text-xs uppercase tracking-widest text-cream-200/70 mt-1">
              Phase 1 Backend & MongoDB Verification
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cream-200/80 hover:text-gold-400 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 rounded-xl bg-charcoal-800 border border-charcoal-700">
            <div className="flex items-center gap-3">
              <Server className="w-5 h-5 text-gold-400" />
              <div>
                <p className="text-sm font-semibold">Backend API</p>
                <p className="text-xs text-cream-200/60">/api/health</p>
              </div>
            </div>
            {loading ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-cream-200/70">
                <Loader2 className="w-4 h-4 animate-spin" /> Checking
              </span>
            ) : health ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                <AlertTriangle className="w-4 h-4" /> Offline
              </span>
            )}
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-charcoal-800 border border-charcoal-700">
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-spice-400" />
              <div>
                <p className="text-sm font-semibold">MongoDB Database</p>
                <p className="text-xs text-cream-200/60">
                  {health?.database?.name || "Awaiting MONGODB_URI"}
                </p>
              </div>
            </div>
            {loading ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-cream-200/70">
                <Loader2 className="w-4 h-4 animate-spin" /> Checking
              </span>
            ) : dbConnected ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                <AlertTriangle className="w-4 h-4" />{" "}
                {health?.database?.state || "Pending"}
              </span>
            )}
          </div>
        </div>

        {error && (
          <p className="mt-4 text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
            Start the backend server with <code>npm run dev</code> inside{" "}
            <code>backend/</code>. ({error})
          </p>
        )}
      </div>
    </div>
  );
}

export default SystemStatusPage;
