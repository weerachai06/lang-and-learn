-- Accounts from before email verification count as verified, so nobody is locked out.
UPDATE auth_user SET emailVerified = 1;
