/**
 * IDs locais gerados no cliente.
 * ULID-like: timestamp (base32) + aleatório (base32), ordenável por criação.
 */
const ENCODING = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford Base32

function encodeTime(now: number, len: number): string {
  let str = '';
  let t = now;
  for (let i = len; i > 0; i--) {
    const mod = t % 32;
    str = ENCODING[mod] + str;
    t = Math.floor(t / 32);
  }
  return str;
}

function randomChar(): string {
  return ENCODING[Math.floor(Math.random() * 32)];
}

/** Gera um ULID (26 caracteres), ordenável temporalmente. */
export function ulid(): string {
  return encodeTime(Date.now(), 10) + Array.from({ length: 16 }, randomChar).join('');
}

/** Extrai o timestamp de criação de um ULID. */
export function ulidTime(id: string): number {
  let t = 0;
  for (const c of id.slice(0, 10)) {
    t = t * 32 + ENCODING.indexOf(c);
  }
  return t;
}

// ---- deviceId -------------------------------------------------------------

const DEVICE_ID_KEY = 'gestor.deviceId';

/** Identificador estável deste dispositivo/navegador (persistido em localStorage). */
export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = ulid();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}
