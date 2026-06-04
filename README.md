# Stash

Stash is a lightweight Chrome extension that automatically syncs your **Accepted CSES submissions** to a GitHub repository — and keeps your README progress table up to date.

No polling. No UI. No external servers. It just works.

---

## Features

- Detects accepted submissions on CSES result pages
- Extracts source code, problem name, and language automatically
- Pushes solutions to GitHub under `Problem Name/Solution.<ext>`
- Supports multiple languages per problem (Java + C++ both saved, not overwritten)
- Updates the README progress table on every new solve
- Tracks solved problems locally to avoid double-counting

---

## Repository Structure

```
Problem Name/
  Solution.java
  Solution.cpp     ← multiple languages supported
Problem Name 2/
  Solution.py
...
```

---

## Installation

1. Clone this repo:
   ```
   git clone https://github.com/<your-username>/Stash.git
   ```

2. Open Chrome → `chrome://extensions`

3. Enable **Developer Mode** (top-right)

4. Click **Load unpacked** → select the `Stash` directory

---

## Setup (Required)

Stash uses the GitHub Contents API. You need a Personal Access Token (PAT).

### Step 1: Create a GitHub PAT

1. GitHub → **Settings → Developer Settings → Personal Access Tokens**
2. Generate a new token with `repo` scope (or `public_repo` for public repos)

### Step 2: Configure the Extension

Open `chrome://extensions` → find **Stash** → click **Service Worker** → **Inspect**

In the DevTools console, run:

```js
chrome.storage.local.set({
  githubToken: "ghp_YOUR_TOKEN",
  githubUsername: "your-github-username",
  githubRepo: "CSES",  // or whatever your repo is named
});
```

This only needs to be done once.

---

## Usage

1. Go to any CSES problem and submit your solution
2. CSES redirects to `cses.fi/problemset/result/<id>` on submission
3. If the result is **ACCEPTED**, Stash automatically:
   - Pushes `Problem Name/Solution.<ext>` to GitHub
   - Updates the README progress table

That's it.

---

## Supported Languages

| CSES Language | Extension |
|---------------|-----------|
| C / C++17 / C++20 | `.cpp` / `.c` |
| Java | `.java` |
| Python3 / PyPy3 | `.py` |
| Go | `.go` |
| Rust | `.rs` |
| JavaScript / Node.js | `.js` |
| Kotlin | `.kt` |
| C# | `.cs` |
| Ruby | `.rb` |
| Scala | `.scala` |
| Swift | `.swift` |

Unknown languages fall back to `.txt`.

---

## Security

- Token stored locally via `chrome.storage.local`
- No hardcoded credentials, no external servers
- All GitHub communication goes directly to `api.github.com`

---

## Limitations

- Chrome only (Manifest V3)
- No UI by design — configure once via DevTools console
- README section mapping is hardcoded for known CSES problems; unknown problems won't update the table (but the solution still gets pushed)
