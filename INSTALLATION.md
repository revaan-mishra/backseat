# Installation Guide

Backseat is a private web app built to be used alongside GTA VI.

It does not need to be installed through the App Store. Because Backseat is
designed as a phone-first companion, the best experience is running it through
iPhone Safari — either directly on your Mac through a local server, or as an
installed home screen web app.

There are three ways to use Backseat.

---

## Option 1 — Open Directly on Desktop ✅ Easiest

This is the quickest way to explore Backseat.

1. Download or clone this repository
2. Open the `Backseat` folder
3. Double-click **`Backseat.html`**
4. The app will open in your default desktop browser

> Catalogue assets are embedded directly into the app, so no internet connection
> or local server is required for Option 1.

This method is best for browsing on a computer, reviewing content, or exploring
the app for the first time.

> **Note:** On desktop this opens as a standard website. The layout has been
> designed primarily for iPhone, so for the intended experience, Option 2 or
> Option 3 is recommended.

---

## Option 2 — View on iPhone Through Your Mac ✅ Recommended

This is the recommended way to use Backseat during private alpha.

Backseat includes a small built-in local server that lets your iPhone open the
app through your Mac over the same Wi-Fi network.

### What you need

- A Mac
- An iPhone
- Both devices connected to the **same Wi-Fi network**
- Python 3 *(already installed on most modern Macs)*

### Step 1 — Download Backseat

Download this repository and unzip it if necessary.

You should end up with a folder that contains:

```text
Backseat/
Start.command
serve.py
```

### Step 2 — Start the local server

Open the Backseat folder and **double-click `Start.command`**.

A Terminal window will open and display an address similar to this:

```text
http://192.168.1.34:8000
```

> Your address may be slightly different. That is completely normal.

### Step 3 — Open Backseat on your iPhone

1. Pick up your iPhone
2. Make sure it is connected to the **same Wi-Fi network as your Mac**
3. Open **Safari**
4. Type the address shown in Terminal into the address bar
5. Press **Go**

Backseat should now open on your iPhone.

### While using Backseat

- Keep the Terminal window open
- Keep your Mac awake
- Both devices should stay on the same Wi-Fi network

### When you are finished

Go back to Terminal and press:

```text
Control + C
```

That will stop the Backseat server.

---

## Option 3 — Install Backseat as an App on iPhone ⭐ Best Experience

This option makes Backseat feel like a real standalone app on your iPhone.

Once installed, Backseat can be opened directly from your Home Screen and used
almost like a native application.

> Option 3 still requires the Mac server to be running while you use Backseat
> during the private alpha stage.

### Step 1 — Start the server

On your Mac, double-click **`Start.command`** and leave Terminal open.

### Step 2 — Open Backseat in Safari

On your iPhone, open **Safari** and visit the local address shown in Terminal.

### Step 3 — Add Backseat to your Home Screen

1. Tap the **Share** button in Safari
2. Scroll down and tap **Add to Home Screen**
3. Name it **Backseat**
4. Tap **Add**

Backseat will now appear on your iPhone Home Screen like a normal app.

---

## A Note About Saving Your Data

Backseat stores your saved picks, completed entries, hidden suggestions, and
preferences locally in your browser.

This means:

- Your data belongs to **that browser**
- Different browsers do not share the same Backseat data
- The file-opened desktop version and the iPhone version use **separate storage**

Because of that, Backseat includes a built-in backup system.

To keep your data safe, or to move it between devices:

> Go to **Preferences → Export Backup**

To restore it later:

> Go to **Preferences → Restore Backup**

---

## Troubleshooting

### The address did not open on my iPhone

- Make sure both devices are on the same Wi-Fi network
- Close and reopen Safari
- Check that Terminal is still open and the server is still running
- Try typing the `http://` address manually rather than copying it

### The page opened but looks strange

Make sure you opened the address shown by `Start.command`, not
`Backseat.html` directly from inside the folder.

### I double-clicked Start.command and nothing happened

On some Macs, macOS may ask for permission the first time a Terminal command
file is opened.

If that happens:

1. Open **System Settings**
2. Go to **Privacy & Security**
3. Scroll down and allow **Start.command** to open
4. Double-click it again
