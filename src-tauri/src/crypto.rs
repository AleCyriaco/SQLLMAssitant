use aes_gcm::aead::{Aead, KeyInit, OsRng};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use rand::RngCore;
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

/// Derive a 32-byte key from machine-specific seed material (hostname + username).
/// This is NOT cryptographically strong key derivation -- it ties encryption to the
/// local machine so the SQLite file is not trivially portable, which is adequate
/// for stored database credentials in a desktop tool.
fn derive_key() -> [u8; 32] {
    let hostname = std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "default-host".to_string());
    let username = std::env::var("USERNAME")
        .or_else(|_| std::env::var("USER"))
        .unwrap_or_else(|_| "default-user".to_string());

    let seed = format!("sqllm-assistant::{}::{}", hostname, username);

    // Hash the seed multiple times to fill 32 bytes
    let mut key = [0u8; 32];
    for i in 0..4 {
        let mut hasher = DefaultHasher::new();
        format!("{}::chunk::{}", seed, i).hash(&mut hasher);
        let h = hasher.finish().to_le_bytes();
        key[i * 8..(i + 1) * 8].copy_from_slice(&h);
    }
    key
}

/// Encrypt a plaintext string using AES-256-GCM.
/// Returns a base64-encoded string containing the 12-byte nonce prepended to the ciphertext.
pub fn encrypt(plaintext: &str) -> Result<String, String> {
    let key = derive_key();
    let cipher =
        Aes256Gcm::new_from_slice(&key).map_err(|e| format!("Failed to create cipher: {}", e))?;

    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| format!("Encryption failed: {}", e))?;

    // Prepend nonce to ciphertext
    let mut combined = Vec::with_capacity(12 + ciphertext.len());
    combined.extend_from_slice(&nonce_bytes);
    combined.extend_from_slice(&ciphertext);

    Ok(BASE64.encode(&combined))
}

/// Decrypt a base64-encoded nonce+ciphertext string produced by `encrypt`.
pub fn decrypt(encrypted: &str) -> Result<String, String> {
    let key = derive_key();
    let cipher =
        Aes256Gcm::new_from_slice(&key).map_err(|e| format!("Failed to create cipher: {}", e))?;

    let combined = BASE64
        .decode(encrypted)
        .map_err(|e| format!("Base64 decode failed: {}", e))?;

    if combined.len() < 12 {
        return Err("Encrypted data too short".to_string());
    }

    let (nonce_bytes, ciphertext) = combined.split_at(12);
    let nonce = Nonce::from_slice(nonce_bytes);

    let plaintext = cipher
        .decrypt(nonce, ciphertext)
        .map_err(|e| format!("Decryption failed: {}", e))?;

    String::from_utf8(plaintext).map_err(|e| format!("UTF-8 decode failed: {}", e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encrypt_decrypt_roundtrip() {
        let original = "my_secret_password_123!";
        let encrypted = encrypt(original).expect("encryption should succeed");
        assert_ne!(encrypted, original);
        let decrypted = decrypt(&encrypted).expect("decryption should succeed");
        assert_eq!(decrypted, original);
    }

    #[test]
    fn test_different_nonces() {
        let original = "same_input";
        let enc1 = encrypt(original).unwrap();
        let enc2 = encrypt(original).unwrap();
        // Two encryptions of the same plaintext should differ (random nonce)
        assert_ne!(enc1, enc2);
    }
}
