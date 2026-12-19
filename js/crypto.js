// Pure crypto helper with Web Crypto API (SHA-256) and JS fallback for non-HTTPS LAN HTTP

const FALLBACK_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomHex(bytes = 16) {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    globalThis.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < bytes; i++) {
    out += Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
  }
  return out;
}

export function generateRecoveryKey() {
  let raw = '';
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    globalThis.crypto.getRandomValues(arr);
    for (let i = 0; i < 12; i++) raw += FALLBACK_ALPHABET[arr[i] % FALLBACK_ALPHABET.length];
  } else {
    for (let i = 0; i < 12; i++) raw += FALLBACK_ALPHABET[Math.floor(Math.random() * FALLBACK_ALPHABET.length)];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

// Compact pure-JS SHA-256 fallback (used only if crypto.subtle is unavailable on plain HTTP LAN)
function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  let hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    hash = hash.slice(0, 8);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashSecret(secret, salt) {
  const input = `${salt}::kanakku::${String(secret)}`;
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
    const enc = new TextEncoder();
    let buf = enc.encode(input);
    // Iterated SHA-256 stretching
    for (let i = 0; i < 1200; i++) {
      buf = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buf));
    }
    return 'wc:' + Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = input;
  for (let i = 0; i < 250; i++) {
    h = sha256Fallback(h);
  }
  return 'fb:' + h;
}

export async function verifySecret(secret, salt, expectedHash) {
  if (!expectedHash) return false;
  const input = `${salt}::kanakku::${String(secret)}`;
  if (expectedHash.startsWith('wc:') && globalThis.crypto?.subtle) {
    const computed = await hashSecret(secret, salt);
    return computed === expectedHash;
  }
  if (expectedHash.startsWith('fb:')) {
    let h = input;
    for (let i = 0; i < 250; i++) h = sha256Fallback(h);
    return 'fb:' + h === expectedHash;
  }
  return (await hashSecret(secret, salt)) === expectedHash;
}

export function normalizeRecoveryKey(key) {
  return String(key || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizeAnswer(ans) {
  return String(ans || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
