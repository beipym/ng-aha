You’re always trading XSS risk vs. CSRF risk:

    localStorage: Immune to CSRF, vulnerable to XSS (any JS can getItem()).
    HttpOnly Cookie: Immune to JS token theft (XSS), must defend against CSRF (use SameSite=Lax/Strict + Secure).
    In-Memory (JS/Angular): Immune to CSRF, harder for XSS to steal, dies on F5 (needs silent refresh).

🏆 Gold Standard: Short-lived Access Token in memory + long-lived Refresh Token in an HttpOnly; Secure; SameSite=Lax cookie (fetched on app boot via provideAppInitializer).
