// These checks mirror the server rules so players see a problem before sending the form.
// The server still decides, so its message is shown if it disagrees.

export function loginUsername(value: string): string | undefined {
  return value.trim() ? undefined : 'Enter your username.'
}

export function loginPassword(value: string): string | undefined {
  return value ? undefined : 'Enter your password.'
}

export function displayName(value: string): string | undefined {
  const name = value.trim()

  if (!name) {
    return 'Enter the name other players will see.'
  }

  return name.length > 50 ? 'Use 50 characters or fewer.' : undefined
}

export function newUsername(value: string): string | undefined {
  const name = value.trim()

  if (!name) {
    return 'Choose a username.'
  }

  if (!/^[A-Za-z0-9._-]{3,30}$/.test(name)) {
    return 'Use 3 to 30 letters, numbers, dots, dashes or underscores.'
  }

  return undefined
}

export function newPassword(value: string): string | undefined {
  if (value.length < 8) {
    return 'Use at least 8 characters.'
  }

  return value.length > 72 ? 'Use 72 characters or fewer.' : undefined
}
