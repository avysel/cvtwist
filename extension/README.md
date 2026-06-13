# CV Generator : LinkedIn Import (Chrome extension)

Reads the **open** LinkedIn profile in the browser and opens CV Generator with pre-filled JSON Resume.

## Install (development)

1. `chrome://extensions` → Developer mode
2. **Load unpacked** → select this `extension/` folder
3. Edit `config.js` with your generator URL (e.g. `https://avysel.github.io/cv-generator`)
4. Add the same host to `manifest.json` → `host_permissions` and bridge `content_scripts.matches` if you use a custom domain

## Use

1. Open `https://www.linkedin.com/in/your-profile`
2. Click the extension icon → **Import this profile**
3. CV Generator opens with the JSON draft

Data stays in the browser (Chrome session storage → generator tab). Nothing is sent to a server.
