# Deploying Beko Travel (no Docker)

One Ubuntu/Debian server runs everything next to whatever is already there:

```
internet ──► nginx :80/:443  (bekotravel.al, HTTPS by Let's Encrypt)
               ├── /api/*  ──► backend  127.0.0.1:18080  (systemd: beko-backend, Spring Boot, Java 21)
               └── /*      ──► website  127.0.0.1:13000  (systemd: beko-web, Node, also serves /admin)
                                  backend ──► PostgreSQL, own database beko_travel and user beko_travel
```

The two app ports listen on 127.0.0.1 only; nothing but nginx is reachable from outside. Actuator and Swagger are
not proxied.

Folders:

| Path | What |
|---|---|
| `/var/www/bekotravel/app` | the git clone (source, builds run here) |
| `/var/www/bekotravel/backend/app.jar` | the running backend (`app.jar.prev` = the version before) |
| `/var/www/bekotravel/web` | the running website build |
| `/etc/beko-travel/` | `backend.env` (secrets, mode 640) and `deploy.conf` (ports, paths) |
| `/var/backups/bekotravel` | daily database dumps |
| `/var/www/letsencrypt` | Let's Encrypt challenge webroot, shared with the server's other sites when it exists |

Other projects on the same server (their folders, services, ports and nginx sites) are not touched.

## 1. Domain (once)

At the registrar's DNS panel for `bekotravel.al`:

| Type | Name | Value | TTL |
|---|---|---|---|
| A | `@` (bekotravel.al) | the server's IPv4 | 3600 |
| A | `www` | the server's IPv4 | 3600 |

Remove parking/forwarding records and any `AAAA` record that does not point to this server. Leave `MX`/`TXT`
records for email alone. Check with `dig +short bekotravel.al` before step 3: the certificate needs it.

## 2. Server prerequisites (once)

Node 22 installed system-wide (not through nvm):

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs
```

Java 21, Maven, PostgreSQL, nginx and certbot are installed by the script when missing.

## 3. Install

```bash
sudo git clone https://github.com/seadmustafa/mobility-logistics-system.git /var/www/bekotravel/app
cd /var/www/bekotravel/app
sudo ./deploy/check-server.sh      # read-only: ports, nginx sites, DNS, versions
sudo ./deploy/install.sh           # asks for the first staff admin, then Let's Encrypt's email and terms
```

Ports taken? Choose others for both commands: `sudo BACKEND_PORT=18081 WEB_PORT=13001 ./deploy/install.sh`.
The choice is saved in `/etc/beko-travel/deploy.conf`.

What it does: a system user `beko`, the database and its user with a random password, secrets generated on the
server into `/etc/beko-travel/backend.env` (mode 640), the backend and website builds, two systemd services, one
nginx site (`nginx -t` must pass, other sites untouched), the certificate (auto-renewed) and a daily backup.
The first admin is created on the first start and its password is then removed from the env file.

Running it again is safe: secrets, database and certificate are kept.

## 4. Updates

```bash
cd /var/www/bekotravel/app && sudo ./deploy/update.sh
```

Backs up the database, pulls `main`, rebuilds and restarts. If the new backend or website does not become
healthy, the previous version is put back.

## Operations

| Task | Command |
|---|---|
| Status | `systemctl status beko-backend beko-web` |
| Logs | `journalctl -u beko-backend -f` / `journalctl -u beko-web -f` |
| Restart | `sudo systemctl restart beko-backend beko-web` |
| Settings | `sudo nano /etc/beko-travel/backend.env` then restart the backend |
| Backups | `/var/backups/bekotravel` (02:30 daily, 14 days kept) |
| Restore | `sudo -u postgres pg_restore --clean --if-exists -d beko_travel <file>.dump` |

After installing, sign in at `https://bekotravel.al/admin`, change the admin password, then create the offices
and the vehicles.

## Departures

The backend creates the departures itself: every Thursday at 14:50 (Central European Time), and once at
every start, it makes sure the next 14 days have their daily 18:00 departures on both lines, skipping the
ones that already exist. Tell it which vehicle runs each line, in `/etc/beko-travel/backend.env`:

```bash
TIMETABLE_ITALY_VEHICLE=AA-201-BK     # registration, as in Management → Vehicles
TIMETABLE_FRANCE_VEHICLE=AA-202-BK
TIMETABLE_OFFICE=SHK                  # office code
```

then `sudo systemctl restart beko-backend` and check `journalctl -u beko-backend | grep Timetable`.
Left empty, each line reuses the vehicle and office of its latest departure. Other settings:
`TIMETABLE_DAYS_AHEAD` (14), `TIMETABLE_CRON` (`0 50 14 * * THU`), `TIMETABLE_ZONE` (Europe/Paris). Fiscal receipts stay off (`FISCAL_ENABLED=false`) until the e-Fiskalizimi
registration is done (see the backend README).
