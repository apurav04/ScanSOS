# How to run ScanSOS

These steps work on Windows from whichever folder the project is in.

## 1. Install these once

| Program | Version | Check it in PowerShell |
|---|---|---|
| Java JDK (Eclipse Temurin) | 17 | `java -version` |
| Node.js | 18 or newer | `node --version` |

Open a new PowerShell window after installing. You don't need to install Maven or a database.

## 2. Open PowerShell in the project folder

In File Explorer, open the folder that contains this file. Click the address bar, type `powershell` and press Enter.

## 3. Start it

```powershell
.\start-scansos.ps1
```

1. The first time on a computer, it asks for the settings below. Paste each one, or press Enter to skip it.
2. A second window opens for the website. Keep both windows open.
3. Wait until the first window shows `Started EmergencyQrApplication`.
4. Open <http://localhost:3000>.

The first start is slower because it downloads what the project needs, so you must be online.

## 4. Stop it

Press **Ctrl+C** in both windows.

## Settings it asks for

| Setting | Where to find it | If you skip it |
|---|---|---|
| Neon link | Neon dashboard, connection string | Data is saved in a file on this computer, starting with no accounts |
| Upstash Redis URL | Upstash console, your database's `rediss://` URL | Codes and limits reset when the backend restarts |
| Brevo API key and sender email | Brevo account settings | No emails are sent, and every code is `0000` |
| Razorpay key ID and secret | Razorpay dashboard, in **Test Mode** | The QR unlocks without a payment |

They are saved in your Windows user settings, not in this folder, so a different computer or Windows user is asked
again. Never write them in a project file.

- **Enter the Brevo and Razorpay keys again:** `.\start-scansos.ps1 -ResetKeys`
- **Change the Neon link:** run this, then open a new PowerShell window and start again:

  ```powershell
  [Environment]::SetEnvironmentVariable('SCANSOS_DATABASE_URL', $null, 'User')
  ```

Codes sent to **phone numbers** are always `0000`, because SMS is not connected.

## Try it with a real phone

```powershell
.\start-scansos-phone.ps1
```

Use this instead of the normal start. It creates a temporary public link, so a phone can open the site and share its location.

1. Open the `trycloudflare.com` link it prints on your phone.
2. Sign in, or create a profile and complete the test payment.
3. Download or print the QR and scan it with a phone camera.
4. Tap **Notify contacts** and allow location. The emergency contacts get an email if Brevo is set up.

**The link changes every time.** Stickers made during an earlier run won't open, so download a new QR each time.
Anyone with the link can open the site while it is running.

## Check that the code works

```powershell
.\mvnw.cmd test
```

Look for `BUILD SUCCESS`. The tests use made-up people and never touch Neon, Brevo or Razorpay. If it says
`JAVA_HOME` is missing or invalid, set it to your Java 17 folder first.

## If something goes wrong

| Problem | What to do |
|---|---|
| `Port 8080 is already in use` (or 3000) | ScanSOS or another app is already running. Press Ctrl+C in its window. |
| `Java 17 was not found` | Install the Java 17 **JDK** and open a new PowerShell window. |
| `Node.js was not found` | Install Node.js and open a new PowerShell window. |
| `running scripts is disabled on this system` | On your own computer, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. On a work computer, ask IT. |
| `SCANSOS_DATABASE_URL is not valid` | Copy the whole connection string from Neon again and change it as shown above. |
| The website opens but sign-in or saving fails | The backend isn't ready. Wait for `Started EmergencyQrApplication`, or read the error in its window. |
| Website errors after copying the project | Delete the `frontend\node_modules` folder and start again. |
| The phone link stopped working | Run `.\start-scansos-phone.ps1` again and use the new link. |

For what the app does and how the code is organised, see [README.md](README.md).
