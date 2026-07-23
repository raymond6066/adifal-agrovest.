"use client";

export function LogoutButton() {
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
  }
  return (
    <button className="logout-button" type="button" onClick={() => void logout()}>
      Sign out
    </button>
  );
}
