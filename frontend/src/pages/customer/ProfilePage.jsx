import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Camera,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Save,
  User,
} from "lucide-react";
import toast from "react-hot-toast";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  evaluatePasswordStrength,
  isValidMobile,
  normalizeMobile,
} from "../../utils/validation.js";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

function ProfilePage() {
  const { t } = useTranslation();
  const { user, capabilities, updateProfile, changePassword, uploadAvatar, logout } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [name, setName] = useState(user?.name || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [pwdError, setPwdError] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const newPwdStrength = evaluatePasswordStrength(pwdForm.newPassword);
  const initial = (user?.name || "U").charAt(0).toUpperCase();
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError("");

    if (name.trim().length < 2) {
      setProfileError(t("auth.errors.nameRequired"));
      return;
    }
    if (!isValidMobile(mobile)) {
      setProfileError(t("auth.errors.mobileInvalid"));
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim(), mobile });
      toast.success(t("profile.updatedToast"), { style: toastStyle });
    } catch (err) {
      setProfileError(err?.response?.data?.message || t("auth.errors.genericError"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("profile.invalidImageType"), { style: toastStyle });
      return;
    }

    setUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      toast.success(t("profile.avatarUpdated"), { style: toastStyle });
    } catch (err) {
      toast.error(err?.response?.data?.message || t("auth.errors.genericError"), {
        style: toastStyle,
      });
    } finally {
      setUploadingAvatar(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError("");

    if (!pwdForm.currentPassword) {
      setPwdError(t("auth.errors.passwordRequired"));
      return;
    }
    if (!newPwdStrength.isStrong) {
      setPwdError(t("auth.errors.passwordWeak"));
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmNewPassword) {
      setPwdError(t("auth.errors.passwordMismatch"));
      return;
    }

    setSavingPwd(true);
    try {
      await changePassword(pwdForm);
      setPwdForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
      toast.success(t("profile.passwordUpdated"), { style: toastStyle });
    } catch (err) {
      setPwdError(err?.response?.data?.message || t("auth.errors.genericError"));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-400 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t("dashboard.goToDashboard")}
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {t("profile.title")}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-400/40 text-red-300 hover:bg-red-500/10 text-sm font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t("auth.logout")}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left Avatar & Account Meta Card */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-3xl bg-charcoal-900 border border-gold-500/20 p-6 text-center shadow-xl">
              <div className="relative w-28 h-28 mx-auto mb-4">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-28 h-28 rounded-full object-cover border-2 border-gold-400/60"
                  />
                ) : (
                  <div className="w-28 h-28 rounded-full bg-gradient-to-br from-gold-400 to-spice-500 text-charcoal-950 font-display text-4xl font-bold flex items-center justify-center shadow-glow">
                    {initial}
                  </div>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <button
                  type="button"
                  disabled={uploadingAvatar || !capabilities.cloudinaryConfigured}
                  onClick={() => fileRef.current?.click()}
                  title={
                    capabilities.cloudinaryConfigured
                      ? t("profile.uploadPhoto")
                      : t("profile.cloudinaryPending")
                  }
                  className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-charcoal-950 border border-gold-400/60 text-gold-400 flex items-center justify-center hover:bg-gold-400 hover:text-charcoal-950 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
              </div>

              <h2 className="font-display text-xl font-bold text-white">{user?.name}</h2>
              <p className="text-xs text-cream-200/70 mt-1">{user?.email}</p>

              <div className="mt-5 pt-5 border-t border-white/10 space-y-2.5 text-xs text-left text-cream-200/80">
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gold-400" />
                  {user?.mobile}
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-spice-400" />
                  {t("profile.memberSince")}: {joinedDate}
                </p>
              </div>

              {!capabilities.cloudinaryConfigured && (
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-400/25 p-3 text-[11px] text-amber-200 text-left">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{t("profile.cloudinaryPending")}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Forms */}
          <div className="lg:col-span-8 space-y-7">
            {/* Edit Profile Form */}
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl bg-charcoal-900 border border-white/10 p-6 sm:p-8 shadow-xl space-y-5"
            >
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <User className="w-5 h-5 text-gold-400" />
                {t("profile.editSectionTitle")}
              </h2>

              {profileError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-200">
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-cream-100 mb-1.5">
                    {t("auth.fullName")}
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-3 text-sm text-white"
                  />
                </div>

                <div>
                  <label htmlFor="prof-mobile" className="block text-xs font-semibold text-cream-100 mb-1.5">
                    {t("auth.mobile")}
                  </label>
                  <input
                    id="prof-mobile"
                    type="tel"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => setMobile(normalizeMobile(e.target.value))}
                    className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-3 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-cream-200/70 mb-1.5">
                  {t("auth.email")} ({t("profile.readOnly")})
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-cream-200/40 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    disabled
                    value={user?.email || ""}
                    className="w-full rounded-xl bg-charcoal-950/60 border border-white/10 pl-11 pr-4 py-3 text-sm text-cream-200/60 cursor-not-allowed"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {savingProfile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {t("profile.saveChanges")}
              </button>
            </form>

            {/* Change Password Form */}
            <form
              onSubmit={handleChangePassword}
              className="rounded-3xl bg-charcoal-900 border border-white/10 p-6 sm:p-8 shadow-xl space-y-5"
            >
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-gold-400" />
                {t("profile.changePasswordTitle")}
              </h2>

              {pwdError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-200">
                  {pwdError}
                </div>
              )}

              <div>
                <label htmlFor="cur-pwd" className="block text-xs font-semibold text-cream-100 mb-1.5">
                  {t("profile.currentPassword")}
                </label>
                <PasswordInput
                  id="cur-pwd"
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="new-pwd" className="block text-xs font-semibold text-cream-100 mb-1.5">
                    {t("auth.newPassword")}
                  </label>
                  <PasswordInput
                    id="new-pwd"
                    value={pwdForm.newPassword}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                    }
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>

                <div>
                  <label htmlFor="confirm-new-pwd" className="block text-xs font-semibold text-cream-100 mb-1.5">
                    {t("auth.confirmPassword")}
                  </label>
                  <PasswordInput
                    id="confirm-new-pwd"
                    value={pwdForm.confirmNewPassword}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, confirmNewPassword: e.target.value }))
                    }
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPwd}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full border border-gold-400/50 text-gold-400 hover:bg-gold-400 hover:text-charcoal-950 font-bold text-sm disabled:opacity-60 transition-all"
              >
                {savingPwd ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                {t("profile.updatePasswordButton")}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

export default ProfilePage;
