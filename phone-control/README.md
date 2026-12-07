# Phone Control — PC diye Android phone full control

Windows PC theke Android phone er screen dekha, mouse diye tap/klik, keyboard diye typing, ar PC-phone er moddhe copy-paste — sob ek sathe. Eta **scrcpy** naam er free open-source tool (Google er Android team er developers der banano) use kore kaj kore, ar phone e **kono app install korte hoy na**.

---

## Ki lagbe

- PC: Windows 10 / 11
- Phone: Android 5+ (Android 11 hole WiFi te cable chara o connect kora jabe)
- PC ar phone **same WiFi** te thakle cable charai cholbe

---

## Step 1 — Phone setup (ekbar korte hobe)

1. **Settings > About phone** e jao → **Build number** e 7 bar tap koro → "Developer mode on" hoye jabe.
2. **Settings > System > Developer options** khulo (kono phone e sudhu Settings e search koro "developer").
3. **USB debugging** ON koro.
4. Android 11+ hole **Wireless debugging** o ON koro (cable chara connect korte chaile).

## Step 2 — Install (PC te, ekbar)

`1-Install-PhoneControl.bat` file e double-click koro. Eta nije scrcpy download kore install korbe (internet lagbe, ~40 MB).

## Step 2.5 — Aram er upay: Graphical App (recommended)

Script er bodole ekta chhoto **window app** use korte paro — button chaplei connect hobe:

- `3-PhoneControl-App.bat` double-click koro (prothom bar ek compile kore nije `PhoneControl.exe` banabe, kono extra install lagbe na)
- Window e 4 ta button: **Connect USB**, **WiFi First Time**, **WiFi Reconnect**, **Pair Wireless (Android 11+)**
- Niche ekta log box — ki hocche sob dekhabe. Ar scrcpy crash korle nije nije audio/video fallback try korbe

Note: App ta chalate age Step 2 er install ekbar korte hobe (scrcpy file gulo lagbe).

## Step 3 — Connect koro

`2-Start-PhoneControl.bat` double-click koro. Menu dekhabe:

- **[1] USB** — cable diye connect. Prothom bar eta use koro (phone e "Allow USB debugging?" popup asle Allow dio).
- **[2] WiFi first time** — USB cable lagano thakle eta choose koro. Phone er IP auto-detect kore WiFi mode on korbe. Erpor cable khule dio.
- **[3] WiFi reconnect** — erpor din din sudhu eta choose korle cable charai connect hobe.
- **[4] WiFi pair (Android 11+)** — kono din cable lagate hobe na. Phone e *Wireless debugging > Pair device with pairing code* khule code ta dile hobe.

Connect korle phone er screen PC te ek window te khule jabe. Ekhn:

- **Mouse diye tap/klik/scroll** koro
- **Keyboard diye Bangla-English jekono typing** koro
- Phone er screen off thakleo PC theke control cholbe

## PC ↔ Phone copy-paste

- **Phone → PC:** phone e kichu select/copy koro, tarpor scrcpy window te **Ctrl+C** chapo — phone er clipboard PC te cole asbe, ekhn jekhane cao paste koro.
- **PC → Phone:** PC e kichu copy koro (Ctrl+C), tarpor scrcpy window te **Ctrl+V** chapo — phone e paste hoye jabe (jemon WhatsApp message box e).
- Chhoto tips: scrcpy window te phone er clipboard auto-sync o hoy, tai simple text copy-paste korte Ctrl+C/V i enough.

## Useful shortcuts (scrcpy window e)

| Shortcut | Kaj |
|---|---|
| `Ctrl+H` | Home |
| `Ctrl+B` | Back |
| `Ctrl+S` | Recent apps |
| `Ctrl+F` | Fullscreen |
| `Ctrl+O` | Phone screen off (PC te chalu thakbe) |
| `Ctrl+Shift+O` | Phone screen on |
| `Ctrl+P` | Power button |
| `Ctrl+V` | PC clipboard phone e paste |
| `Ctrl+C` | Phone clipboard PC te copy |

## Somossha hole

- **"No USB device found"** → Phone e USB debugging ON ache kina check koro, ar "Allow USB debugging" popup ta allow korecho kina.
- **WiFi reconnect kaj korche na** → Phone er IP bodlachhe hote pare (WiFi e ge Settings > About phone > IP address dekho). Menu 3 e IP ta abar dile hobe, othoba ekbar menu 2 diye abar setup koro.
- **Lag/late screen** → WiFi signal valo na hole USB cable use koro, othoba `2-Start` er menu 1 diye cholao.

---

 sob kichu free ar open-source ([scrcpy](https://github.com/Genymobile/scrcpy)). Phone e kono data PC te jay na — screen ar control local WiFi/USB diye jay.
