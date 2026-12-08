import React, { useState } from "react";
import { User, Key, Save } from "../components/AnimatedIcons";
import { toast } from "react-toastify";
import PageTransition from "../components/PageTransition";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [username, setUsername] = useState(user?.username || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put("/auth/profile", { username, phone });
      setUser(res.data.user);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.put("/auth/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Password change failed.");
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "2rem" }}>
        <div style={{ marginBottom: "1.75rem" }}>
          <h1 tabIndex={-1} style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
            Account Settings
          </h1>
          <p style={{ color: "var(--text-secondary)", margin: "0.35rem 0 0" }}>
            Signed in as <strong style={{ color: "#fff" }}>{user?.email}</strong>
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
          <section className="surface-card" style={{ padding: "1.6rem" }}>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "1.1rem", display: "flex", alignItems: "center", gap: 8 }}>
              <User size={18} color="var(--red-primary)" /> Profile Details
            </h2>
            <form onSubmit={handleSaveProfile}>
              <div className="form-field">
                <label htmlFor="prof-username" className="form-label">Username</label>
                <input
                  id="prof-username"
                  type="text"
                  className="form-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="prof-phone" className="form-label">Phone Number</label>
                <input
                  id="prof-phone"
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-red" disabled={savingProfile}>
                <Save size={16} /> {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>

          <section className="surface-card" style={{ padding: "1.6rem" }}>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "1.1rem", display: "flex", alignItems: "center", gap: 8 }}>
              <Key size={18} color="var(--red-primary)" /> Change Password
            </h2>
            <form onSubmit={handleUpdatePassword}>
              <div className="form-field">
                <label htmlFor="cur-pwd" className="form-label">Current Password</label>
                <input
                  id="cur-pwd"
                  type="password"
                  className="form-input"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="new-pwd" className="form-label">New Password</label>
                <input
                  id="new-pwd"
                  type="password"
                  className="form-input"
                  autoComplete="new-password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-white" disabled={savingPwd}>
                {savingPwd ? "Updating..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>
      </main>
    </PageTransition>
  );
}

