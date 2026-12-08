'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

const INVALID_CREDENTIALS = 'Deze inloggegevens kloppen niet. Controleer je gebruikersnaam en wachtwoord.';
const LOGIN_UNAVAILABLE = 'Inloggen is nu niet mogelijk. Probeer het later opnieuw.';

async function login(username: string, password: string) {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    });
    if (response.ok) return '';
    return response.status === 400 || response.status === 401 ? INVALID_CREDENTIALS : LOGIN_UNAVAILABLE;
  } catch {
    return 'Geen verbinding. Probeer het opnieuw.';
  }
}

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const formData = new FormData(event.currentTarget);
    const username = String(formData.get('username') ?? '').trim();
    const password = String(formData.get('password') ?? '');

    setSubmitting(true);
    const loginError = await login(username, password);
    if (!loginError) {
      setError('');
      router.push('/dashboard');
      return;
    }
    setError(loginError);
    setSubmitting(false);
  }

  return (
    <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
      <Input
        label="Gebruikersnaam"
        name="username"
        autoComplete="username"
        placeholder="Je gebruikersnaam"
        required
      />
      <Input
        label="Wachtwoord"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Je wachtwoord"
        required
      />
      {error && (
        <p
          className="border-habico-orange-red/20 bg-habico-orange-red/5 text-habico-orange-red rounded-xl border px-4 py-3 text-sm leading-relaxed font-medium"
          role="alert"
        >
          {error}
        </p>
      )}
      <Button className="mt-1 w-full" type="submit" disabled={submitting}>
        {submitting ? 'Bezig met inloggen…' : 'Inloggen'} <span aria-hidden="true">↗</span>
      </Button>
      <p className="text-habico-blue/60 text-center text-xs">
        Demo: admin <span className="text-habico-grey px-1">/</span> habico123
      </p>
    </form>
  );
}
