export function getDisplayName(user: {
  username?: string | null;
  name?: string | null;
}): string {
  return user.username ?? user.name ?? "Utilisateur";
}

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (trimmed.length < 3) return "Le pseudo doit contenir au moins 3 caractères.";
  if (trimmed.length > 24) return "Le pseudo ne peut pas dépasser 24 caractères.";
  if (!/^[a-zA-Z0-9_\-. ]+$/.test(trimmed)) {
    return "Le pseudo ne peut contenir que des lettres, chiffres, espaces, tirets et underscores.";
  }
  return null;
}

export function validateImageUrl(image: string): string | null {
  const trimmed = image.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return "L'URL de l'image doit commencer par http:// ou https://.";
    }
  } catch {
    return "URL de l'image invalide.";
  }
  return null;
}
