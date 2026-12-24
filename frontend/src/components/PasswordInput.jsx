import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Lock className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        className={`w-full rounded-xl bg-charcoal-950 border pl-11 pr-11 py-3 text-sm text-white placeholder:text-cream-200/40 focus:outline-none transition-colors disabled:opacity-50 ${
          error
            ? "border-red-500/70 focus:border-red-400"
            : "border-white/15 focus:border-gold-400"
        }`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-cream-200/60 hover:text-gold-400 transition-colors"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export default PasswordInput;
