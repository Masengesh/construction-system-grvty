// JWT utility using standard Web Crypto API (fully compatible with Edge Runtime and Node.js)

const encoder = new TextEncoder();

function arrayBufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToArrayBuffer(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getCryptoKey(secret) {
  return await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Sign a payload and return a JWT
 * @param {Object} payload - The payload to encode in the token
 * @param {string} secret - The secret key to sign the token with
 * @param {number} expiresInSeconds - Token lifespan (default: 24 hours)
 */
export async function signJWT(payload, secret, expiresInSeconds = 86400) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;
  
  const fullPayload = {
    ...payload,
    iat: now,
    exp,
  };

  const headerBase64 = arrayBufferToBase64Url(encoder.encode(JSON.stringify(header)));
  const payloadBase64 = arrayBufferToBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  
  const tokenInput = `${headerBase64}.${payloadBase64}`;
  const key = await getCryptoKey(secret);
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(tokenInput)
  );
  
  const signatureBase64 = arrayBufferToBase64Url(signatureBuffer);
  return `${tokenInput}.${signatureBase64}`;
}

/**
 * Verify a JWT and return the payload if valid, or null
 * @param {string} token - The JWT token string
 * @param {string} secret - The secret key to verify the token with
 */
export async function verifyJWT(token, secret) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const [headerBase64, payloadBase64, signatureBase64] = parts;
    const tokenInput = `${headerBase64}.${payloadBase64}`;
    
    const key = await getCryptoKey(secret);
    const signature = base64UrlToArrayBuffer(signatureBase64);
    
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signature,
      encoder.encode(tokenInput)
    );
    
    if (!isValid) return null;
    
    const payloadJson = new TextDecoder().decode(base64UrlToArrayBuffer(payloadBase64));
    const payload = JSON.parse(payloadJson);
    
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && now > payload.exp) {
      return null; // Token has expired
    }
    
    return payload;
  } catch (error) {
    console.error('JWT verification failed:', error);
    return null;
  }
}
