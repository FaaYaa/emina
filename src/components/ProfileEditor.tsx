"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ProfileAvatar from "@/components/ProfileAvatar";
import Modal from "@/components/Modal";

interface ProfileEditorProps {
  initialUsername: string;
  initialImage: string;
  googleName: string | null;
}

export default function ProfileEditor({
  initialUsername,
  initialImage,
  googleName,
}: ProfileEditorProps) {
  const router = useRouter();
  const { update } = useSession();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState(initialUsername);
  const [image, setImage] = useState(initialImage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, image }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erreur lors de la mise à jour.");
        return;
      }

      await update();
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  function handleResetGoogle() {
    if (googleName) setUsername(googleName);
    setImage("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-5 py-2.5 rounded-xl bg-sky/10 dark:bg-sky/15 text-navy dark:text-gray-100 font-semibold text-sm hover:bg-sky/20 dark:hover:bg-sky/25 transition-colors"
      >
        Modifier le profil
      </button>

      <Modal open={open} onClose={() => setOpen(false)}>
        <h2 className="text-xl font-bold text-navy dark:text-gray-100 mb-1">Modifier le profil</h2>
        <p className="text-sm text-navy/50 dark:text-gray-400 mb-6">
          Choisissez votre pseudo et votre photo de profil.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              src={image || null}
              name={username || googleName}
              size={64}
              className="ring-4 ring-gold"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-navy dark:text-gray-100 truncate">
                {username || googleName || "Aperçu"}
              </p>
              <p className="text-xs text-navy/40 dark:text-gray-500">Aperçu du profil</p>
            </div>
          </div>

          <div>
            <label htmlFor="username" className="block text-sm font-medium text-navy dark:text-gray-200 mb-1.5">
              Pseudo
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={googleName || "MonPseudo"}
              maxLength={24}
              className="w-full px-4 py-2.5 rounded-xl border border-sky/30 dark:border-sky/20 bg-white dark:bg-navy/50 text-navy dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gold/50"
            />
          </div>

          <div>
            <label htmlFor="image" className="block text-sm font-medium text-navy dark:text-gray-200 mb-1.5">
              URL de la photo
            </label>
            <input
              id="image"
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://exemple.com/photo.jpg"
              className="w-full px-4 py-2.5 rounded-xl border border-sky/30 dark:border-sky/20 bg-white dark:bg-navy/50 text-navy dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gold/50"
            />
            <p className="text-xs text-navy/40 dark:text-gray-500 mt-1.5">
              Collez un lien vers une image (JPG, PNG, GIF…). Laissez vide pour l&apos;avatar par défaut.
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
            >
              {loading ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-5 py-2.5 rounded-xl text-sm text-navy/60 dark:text-gray-400 hover:text-navy dark:hover:text-gray-100 transition-colors"
            >
              Annuler
            </button>
            {googleName && (
              <button
                type="button"
                onClick={handleResetGoogle}
                className="px-5 py-2.5 rounded-xl text-sm text-sky hover:text-navy dark:hover:text-gray-100 transition-colors ml-auto"
              >
                Réinitialiser
              </button>
            )}
          </div>
        </form>
      </Modal>
    </>
  );
}
