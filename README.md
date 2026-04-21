# QuickCart — Project Structure

## Folder Layout

```
quickcart/
├── public/                        ← Everything Netlify/Vercel/Firebase serves
│   ├── store.html                 ← Public storefront (no inline JS)
│   ├── admin.html                 ← Deals manager (your existing file)
│   ├── submit.html                ← Public deal submission
│   │
│   ├── admin/                     ← Protected admin area
│   │   ├── index.html             ← Dashboard (requires login)
│   │   └── editor.html            ← Page Editor (requires login)
│   │
│   └── assets/
│       └── js/
│           ├── firebase.js        ← Shared Firebase config + helpers (QC.*)
│           ├── auth.js            ← Auth guard (QCAuth.*) — protects /admin/
│           ├── editor.js          ← All page editor logic
│           └── store-bridge.js    ← applyPageConfig + click-to-edit bridge
│
├── firebase/
│   └── database.rules.json        ← Firebase security rules (deploy these!)
│
├── firebase.json                  ← Firebase Hosting config
├── netlify.toml                   ← Netlify config (use this OR firebase.json)
└── vercel.json                    ← Vercel config (use this OR firebase.json)
```

---

## What Changed (Separation of Concerns)

| Before | After |
|--------|-------|
| Firebase URL hardcoded in every HTML file | One place: `assets/js/firebase.js` |
| Auth check copy-pasted in every admin page | One file: `assets/js/auth.js` |
| 700 lines of JS inside `page-editor.html` | Extracted to `assets/js/editor.js` |
| Editor bridge + applyPageConfig inside `store.html` | Extracted to `assets/js/store-bridge.js` |
| No admin route protection | `/admin/**` protected by auth guard + hosting headers |

---

## Deploy to Netlify

1. Push this folder to GitHub
2. Connect repo in Netlify dashboard
3. Set **Publish directory** to `public`
4. Netlify auto-reads `netlify.toml` — done

## Deploy to Vercel

1. Push to GitHub
2. Connect repo in Vercel
3. Set **Output Directory** to `public`
4. Vercel reads `vercel.json` automatically

## Deploy to Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting     # point to "public" folder
firebase deploy
```

Then deploy database rules:
```bash
firebase database:rules:set firebase/database.rules.json
```

---

## Changing Your Firebase URL

Only one file to edit: `public/assets/js/firebase.js`

```js
QC.FB_ROOT = 'https://YOUR-PROJECT-default-rtdb.firebaseio.com';
```

That's it. Every other file picks it up automatically.

---

## How the Page Editor Bridge Works

```
page-editor.html (parent)          store.html (iframe)
      │                                    │
      │  postMessage({action:'applyConfig'})│
      │ ──────────────────────────────────>│ applyPageConfig(cfg)
      │                                    │
      │  postMessage({action:'enableEditMode'})
      │ ──────────────────────────────────>│ enables hover/click listeners
      │                                    │
      │    postMessage({action:'elementClicked'})
      │ <──────────────────────────────────│ user clicks hero headline
      │                                    │
      │  showFloatToolbar() ─ jumpToField()│
      │  (editor panel jumps to h-title)   │
```

Both files must be on the **same domain** for postMessage to work.
On localhost, open `page-editor.html` directly — the iframe loads `store.html`
from the same origin automatically.
