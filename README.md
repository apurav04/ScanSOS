# ScanSOS

ScanSOS gives a driver or rider a QR sticker for their car, bike or helmet. After an accident, anyone can
scan it with a phone camera, see the person's basic medical details and email their emergency contacts.

This is a learning and demo project. It does not contact emergency services; in a real emergency, call 112.

## What it does

**For the owner**

- Sign up with a photo, medical details and two or three emergency contacts, each verified with a code
- Sign in, and reset a forgotten password with an email code
- Unlock the QR sticker with a ₹99 Razorpay test payment
- Print four 8 cm stickers on one A4 page, or download the sticker as an image
- Edit profile details, photo and emergency contacts (only new phone numbers and emails need a code)
- See the 10 most recent alerts, with date, time and a map link when the location was shared
- Get a new QR code if a sticker is lost or the vehicle is sold; the old one stops working
- Delete the account, which removes the profile, photo, contacts and alert history. Payments are not refundable.

**For the person who scans**

- See the owner's name, photo, blood group, city and medical notes, but never their contacts
- Tap **Notify contacts** to email the emergency contacts, with or without sharing a location

## What is in demo mode

| Part | How it works here |
|---|---|
| Phone codes | No SMS is sent. The code is `0000` unless `OTP_FIXED_CODE` is set. |
| Email | Real emails through Brevo when its settings are present, otherwise no email is sent and the code is `0000`. |
| Payment | Razorpay test mode, so no real money moves. Without Razorpay keys the sticker unlocks for free. |

## Built with

- **Backend:** Java 17, Spring Boot 3.2, Spring Data JPA, ZXing for QR codes
- **Frontend:** React 18, Vite 5
- **Database:** PostgreSQL (Neon), or a local H2 file when no database is configured
- **Cache/limits:** Upstash Redis for OTPs, login blocks and alert limits, with an in-memory fallback
- **Security:** BCrypt password hashing (with automatic upgrade of older SHA-256 hashes)
- **Services:** Brevo for email, Razorpay for payments

## Live demo

The app is deployed on Render's free tier at **https://scansos-oqqe.onrender.com** — one Docker
container serves both the website and the API. Free instances sleep after ~15 minutes idle, so the
first visit after a quiet period can take up to a minute to wake up.

## Deployment

### Render (current)

The `Dockerfile` builds the React site, packages it inside the Spring Boot jar and runs one
container. Render builds it automatically on every push to `main`.

Required environment variables on the Render service:

| Name | Value |
|---|---|
| `SCANSOS_DATABASE_URL` | Neon `postgresql://...` URL |
| `SPRING_DATA_REDIS_URL` | Upstash `rediss://...` URL |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Sending email |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Test payments |
| `APP_FRONTEND_URL` | `https://<your-service>.onrender.com` |
| `JAVA_TOOL_OPTIONS` | `-Xmx384m` (Render free has only 512 MB RAM) |

### Oracle Cloud VM (planned)

`deploy/` contains a Docker Compose setup with Caddy for automatic HTTPS, for an always-on Ubuntu VM:

```bash
git clone <repo-url> && cd ScanSOS
bash deploy/setup.sh   # installs Docker, asks for domain + keys, builds and starts
```

See `deploy/.env.example` for the variables it asks for and `deploy/Caddyfile` for the HTTPS setup.

## Run it on Windows

You need Java 17 and Node.js 18 or newer. In PowerShell, from the project folder:

```powershell
.\start-scansos.ps1
```

Open <http://localhost:3000> once the window shows `Started EmergencyQrApplication`. [RUN.md](RUN.md) has the full
instructions, including settings, phone testing and fixes for common problems.

To scan the QR with a real phone, use `.\start-scansos-phone.ps1` instead.

## Settings

All of these are environment variables, and all are optional on your own computer. Never save their values in the project.

| Name | Used for |
|---|---|
| `SCANSOS_DATABASE_URL` | PostgreSQL connection string, exactly as Neon shows it |
| `SPRING_DATA_REDIS_URL` | Upstash `rediss://` URL, so codes and limits survive restarts |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Sending email |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Test payments |
| `APP_FRONTEND_URL` | The website address used in QR codes and links. Default: `http://localhost:3000` |
| `OTP_FIXED_CODE` | The demo code. Default: `0000` |

## Tests

```powershell
.\mvnw.cmd test
```

The tests use an in-memory database and made-up people. They never touch Neon, Brevo or Razorpay.

## API

Paths containing `{profileId}` only work for the signed-in owner of that profile. `{code}` is the random code in the QR link.

| Method and path | Purpose |
|---|---|
| `POST /api/profiles` | Create a profile |
| `GET /api/profiles/{profileId}/public` | The owner's own profile |
| `PUT /api/profiles/{profileId}` | Edit details |
| `POST /api/profiles/{profileId}/photo` | Change photo |
| `GET`, `PUT /api/profiles/{profileId}/contacts` | View or replace emergency contacts |
| `GET /api/profiles/{profileId}/alerts` | Recent alerts |
| `POST /api/profiles/{profileId}/new-qr` | Replace the QR code |
| `POST /api/profiles/{profileId}/delete` | Delete the account (needs the password) |
| `GET /api/qr/{profileId}` | QR code image |
| `GET /api/payments/{profileId}/status` | Payment status |
| `POST /api/payments/{profileId}/create-order`, `/verify` | Test payment |
| `GET /api/profiles/public/slug/{code}` | Public page details |
| `POST /api/emergency/{code}/trigger` | Send an alert (3 per profile every 15 minutes from one device) |
| `POST /api/otp/send`, `/verify` | Verification codes |
| `POST /api/auth/login`, `/logout`, `/forgot-password`, `/verify-security-answer`, `/reset-password` | Account access |

## Project layout

For what every class and file does, see [PROJECT-STRUCTURE.txt](PROJECT-STRUCTURE.txt).

```
src/main/java/com/emergencyqr/   Backend: controllers, services, database code
src/test/                        Backend tests
frontend/src/components/         Website pages and parts
frontend/public/films/           The two demo films
Dockerfile                       Multi-stage image: React build + Spring Boot jar in one container
deploy/                          Oracle VM setup: docker-compose, Caddy HTTPS, setup script
start-scansos.ps1                Start on this computer
start-scansos-phone.ps1          Start with a temporary link for phones
prepare.ps1                      Used by both start scripts to find Java and Node.js
RUN.md                           How to run the project
```
