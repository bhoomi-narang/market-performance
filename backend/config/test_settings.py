"""Isolated SQLite settings for automated tests; production uses PostgreSQL."""
import os
os.environ.setdefault('SECRET_KEY', 'test-only-secret-key-not-for-production')
from .settings import *  # noqa: F401,F403
DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': ':memory:'}}
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
DEBUG = True
ALLOWED_HOSTS = ['testserver', 'localhost', '127.0.0.1']
