# Session Invalidation Mechanics: Multi-Tab Logout & Cross-Tab Sync

## 1. The Mental Model: The Hotel Intercom vs. The Note on the Fridge

Imagine you're staying in a hotel with 5 connecting rooms (5 open browser tabs of your app). You decide to check out (click **Logout** in Tab 1).

* **Without Cross-Tab Sync:** You walk out of Room 1, hand in your key at the front desk, and leave. Meanwhile, Rooms 2–5 still have their doors propped open, happily displaying your private dashboard until someone tries to order room service (make an API call) and gets a `401`.
* **`BroadcastChannel` (The Hotel Intercom):** You press the "All Rooms" button on the intercom in Tab 1 and yell: *"WE'RE CHECKING OUT!"* Every other tab hears it **instantly** in real time, wipes its in-memory state, and redirects to `/login`.
* **`localStorage` + `storage` Event (The Note on the Fridge):** You slap a sticky note on the shared kitchen fridge (`localStorage.setItem('logout-event', Date.now())`). The browser's hall monitor taps every *other* room on the shoulder to tell them the fridge note changed.

---

## 2. Mechanism 1: `BroadcastChannel` API (The Modern Standard)

`BroadcastChannel` lets any browsing context (tabs, iframes, workers) on the **same origin** (`protocol + domain + port`) talk directly to each other via a named pub/sub channel.

```typescript
// cross-tab-auth.service.ts (Angular)
@Injectable({ providedIn: 'root' })
export class CrossTabAuthService implements OnDestroy {
  private channel = new BroadcastChannel('auth_channel');
  private router = inject(Router);
  private tokenService = inject(AuthTokenService);

  constructor() {
    this.channel.onmessage = (event: MessageEvent<{ type: string }>) => {
      if (event.data.type === 'LOGOUT') {
        this.tokenService.clear(); // Wipe in-memory signal/store
        this.router.navigateByUrl('/login');
      }
      if (event.data.type === 'LOGIN') {
        // Optional: another tab logged in—refresh this tab's state!
        window.location.reload();
      }
    };
  }

  broadcastLogout() {
    this.channel.postMessage({ type: 'LOGOUT' });
  }

  ngOnDestroy() {
    this.channel.close();
  }
}
```

> **💡 Aha! #1: `BroadcastChannel` is fire-and-forget (no persistence).**
> Unlike `localStorage`, `BroadcastChannel` doesn't store anything. If Tab 2 is asleep or throttled, it still gets the message when it wakes—**unless** Tab 2 wasn't open yet. That's actually *good* for logout events (you don't want a stale "LOGOUT" message sitting around haunting future sessions).

---

## 3. Mechanism 2: The `localStorage` `storage` Event (The Classic Fallback)

Before `BroadcastChannel` had universal support, devs used `localStorage` as a makeshift message bus.

```typescript
// Tab 1: Trigger logout
localStorage.setItem('app_logout', Date.now().toString());

// Tabs 2..N: Listen for changes
window.addEventListener('storage', (event: StorageEvent) => {
  if (event.key === 'app_logout') {
    authTokenService.clear();
    router.navigateByUrl('/login');
  }
});
```

> **⚠️ Gotcha #1: The `storage` event NEVER fires in the tab that made the change!**
> It only fires in *other* tabs on the same origin. Also, if you write the **exact same value** twice (e.g. `'true'` -> `'true'`), the browser optimizes it away and **doesn't fire the event at all**. Always use `Date.now()` or `crypto.randomUUID()` as the value!

---

## 4. The Server-Side Piece: Why Client Sync Alone Isn't Enough

Clearing Tab 2's UI is great for UX and privacy (so someone walking past your desk doesn't see your data), **but** true session invalidation happens on the backend:

1. **Clear the `HttpOnly` Refresh Cookie:** Your `/api/auth/logout` endpoint must return `Set-Cookie: refresh_token=; Max-Age=0; HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh`.
2. **Revoke the Refresh Token Family:** Delete/revoke the `familyId` in Redis/DB so no tab (or attacker) can silently refresh anymore.
3. **What about the Access Token?** Since JWTs are stateless, an in-flight access token in Tab 2 remains technically valid for its remaining 5–15 minutes unless you either:
   * Keep access tokens **very short-lived** (5 mins), OR
   * Maintain a lightweight **Redis denylist (`jti`)** for explicitly logged-out tokens.

> **💡 Aha! #2: Watch out for the Browser Back Button (`bfcache`)!**
> Even after Tab 2 logs out and navigates to `/login`, if the user hits the browser **Back** button, the browser's Back/Forward Cache (`bfcache`) might restore a frozen snapshot of the authenticated page! Listen to `pageshow` (`if (event.persisted)`) or disable caching (`Cache-Control: no-store`) on sensitive routes to force a re-check.

---

## 5. Quick Comparison Table

| Feature | `BroadcastChannel` | `localStorage` (`storage` event) | Server-Side Revocation + `401` |
| :--- | :--- | :--- | :--- |
| **Speed** | Instant (in-memory IPC) | Instant (disk/storage IPC) | Delayed (until next API call) |
| **Payload** | Any structured-cloneable object | Strings only | N/A |
| **Fires in Sender Tab?** | ❌ No | ❌ No | N/A |
| **Persistence** | None (clean) | Persists in `localStorage` | Persists in DB/Redis |
| **Security** | Same-origin only | Same-origin only | **True** security boundary |
| **Best Used For** | Real-time UI sync (`LOGOUT`/`LOGIN`) | Legacy fallback for `BroadcastChannel` | Actually killing the session |
