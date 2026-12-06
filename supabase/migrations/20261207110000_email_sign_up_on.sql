-- E-mail sign-up on, next to Google (Saurabh, 7 Dec 2026; docs/delivery/2026-12-07-email-sign-up).
-- 20261117100000 shipped it switched off (Google-only). This flips the one row that holds the
-- switch; the sign-up page then shows the name and e-mail form as well as Continue with Google.
-- Everything that guards it is unchanged: the Turnstile check, the 15 new e-mail sign-ups per
-- rolling 24 hours, the confirmation e-mail and the admin kill switch on Admin → Users.
-- To turn it off again: update private.sign_up_settings set email_open = false;

update private.sign_up_settings set email_open = true;
