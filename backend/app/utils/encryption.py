from cryptography.fernet import Fernet
from app.core.config import settings
import base64
import hashlib


def _get_cipher():
    """Get Fernet cipher for encryption/decryption."""
    key = settings.SECRET_KEY
    # Ensure key is 32 bytes for Fernet
    key_bytes = hashlib.sha256(key.encode()).digest()
    cipher_key = base64.urlsafe_b64encode(key_bytes)
    return Fernet(cipher_key)


def encrypt_string(plain_text: str) -> str:
    """Encrypt a plain text string."""
    cipher = _get_cipher()
    encrypted = cipher.encrypt(plain_text.encode())
    return encrypted.decode()


def decrypt_string(encrypted_text: str) -> str:
    """Decrypt an encrypted string."""
    cipher = _get_cipher()
    decrypted = cipher.decrypt(encrypted_text.encode())
    return decrypted.decode()
