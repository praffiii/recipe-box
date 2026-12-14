/** "Selamat pagi / siang / sore / malam" from the phone's own clock. */
export const greeting = (hour: number): string => {
  if (hour >= 4 && hour < 11) return "Selamat pagi"
  if (hour >= 11 && hour < 15) return "Selamat siang"
  if (hour >= 15 && hour < 18) return "Selamat sore"
  return "Selamat malam"
}

/** The name the family sees, or the part of the email before `@` until they pick one. */
export const displayName = (me: { readonly email: string; readonly name: string | null }): string =>
  me.name ?? me.email.split("@")[0] ?? me.email
