"use client";



import { useState } from "react";

import { useRouter } from "next/navigation";

import Modal from "@/components/Modal";



interface PrivacySettingsProps {

  initialProfilePrivate: boolean;

  initialListsPrivate: boolean;

  initialStatsPrivate: boolean;

}



export default function PrivacySettings({

  initialProfilePrivate,

  initialListsPrivate,

  initialStatsPrivate,

}: PrivacySettingsProps) {

  const router = useRouter();

  const [open, setOpen] = useState(false);

  const [profilePrivate, setProfilePrivate] = useState(initialProfilePrivate);

  const [listsPrivate, setListsPrivate] = useState(initialListsPrivate);

  const [statsPrivate, setStatsPrivate] = useState(initialStatsPrivate);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");



  async function handleSave() {

    setLoading(true);

    setError("");



    try {

      const res = await fetch("/api/profile", {

        method: "PATCH",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ profilePrivate, listsPrivate, statsPrivate }),

      });

      const data = await res.json();



      if (!res.ok) {

        setError(data.error || "Erreur lors de la mise à jour.");

        return;

      }



      setOpen(false);

      router.refresh();

    } finally {

      setLoading(false);

    }

  }



  return (

    <>

      <button

        type="button"

        onClick={() => setOpen(true)}

        className="px-5 py-2.5 rounded-xl bg-navy/5 dark:bg-white/10 text-navy dark:text-gray-100 font-semibold text-sm hover:bg-navy/10 dark:hover:bg-white/15 transition-colors"

      >

        Confidentialité

      </button>



      <Modal open={open} onClose={() => setOpen(false)}>

        <h2 className="text-xl font-bold text-navy dark:text-gray-100 mb-1">Confidentialité</h2>

        <p className="text-sm text-navy/50 dark:text-gray-400 mb-6">

          Choisissez ce que les autres utilisateurs peuvent voir sur votre profil.

        </p>



        <div className="space-y-4 mb-6">

          <PrivacyToggle

            label="Profil privé"

            description="Masque votre e-mail aux autres utilisateurs."

            checked={profilePrivate}

            onChange={setProfilePrivate}

          />

          <PrivacyToggle

            label="Listes privées"

            description="Masque vos listes d'animés (sauf les recommandations reçues)."

            checked={listsPrivate}

            onChange={setListsPrivate}

          />

          <PrivacyToggle

            label="Statistiques privées"

            description="Masque le nombre d'amis, les statistiques et la durée de visionnage."

            checked={statsPrivate}

            onChange={setStatsPrivate}

          />

        </div>



        {error && (

          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2 mb-4">

            {error}

          </p>

        )}



        <div className="flex gap-2">

          <button

            type="button"

            onClick={handleSave}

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

        </div>

      </Modal>

    </>

  );

}



function PrivacyToggle({

  label,

  description,

  checked,

  onChange,

}: {

  label: string;

  description: string;

  checked: boolean;

  onChange: (value: boolean) => void;

}) {

  return (

    <label className="flex items-start gap-3 p-4 rounded-xl border border-sky/20 dark:border-sky/15 bg-white/80 dark:bg-navy/40 cursor-pointer hover:border-sky/40 transition-colors">

      <input

        type="checkbox"

        checked={checked}

        onChange={(e) => onChange(e.target.checked)}

        className="mt-1 w-4 h-4 accent-gold rounded"

      />

      <div>

        <span className="font-semibold text-navy dark:text-gray-100 text-sm">{label}</span>

        <p className="text-xs text-navy/50 dark:text-gray-400 mt-0.5 leading-relaxed">{description}</p>

      </div>

    </label>

  );

}

