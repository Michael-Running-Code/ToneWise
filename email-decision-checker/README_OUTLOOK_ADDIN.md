# ToneWise Outlook Add-in

This project includes a Microsoft Outlook task pane add-in MVP for ToneWise.

## Local Backend

From the project folder, run:

```powershell
cd C:\Users\user\ToneWise\ToneWise\email-decision-checker
uvicorn app.main:app --reload
```

The backend serves:

```text
http://127.0.0.1:8000/
http://127.0.0.1:8000/static/taskpane.html
POST http://127.0.0.1:8000/api/analyze-email
```

## HTTPS Requirement

Outlook add-ins require HTTPS for proper sideloading and deployment. The included `manifest.xml` uses:

```text
https://localhost:8000/static/taskpane.html
https://localhost:8000/static/commands.html
```

For local development, use one of these options:

- Use a dev tunnel such as ngrok and replace every `https://localhost:8000` value in `manifest.xml` with your tunnel URL.
- Configure a local HTTPS dev server for the FastAPI app and keep the manifest on `https://localhost:8000`.

The simplest early test path is usually:

```powershell
uvicorn app.main:app --reload
ngrok http 8000
```

Then update `manifest.xml` URLs to the HTTPS ngrok URL before sideloading.

## Sideload the Manifest

1. Start the FastAPI backend.
2. Expose it over HTTPS with a tunnel or local HTTPS server.
3. Update `manifest.xml` so `SourceLocation`, `FunctionFile`, icons, and app domains use that HTTPS URL.
4. Open Outlook.
5. Use Outlook add-in sideloading for your Outlook client:
   - Outlook on the web: open **Get add-ins** or **Apps**, choose **My add-ins**, then upload a custom add-in manifest.
   - Outlook desktop: use the add-ins/custom add-ins flow available in your Microsoft 365 environment.
6. Open an email message.
7. Click **Analyze Email** in the ribbon.
8. The ToneWise task pane opens and can read the current email.

## Permission

The manifest uses:

```xml
<Permissions>ReadItem</Permissions>
```

This is the minimum classic Outlook add-in permission needed for this MVP because ToneWise only reads the current item that the user has opened or selected. It does not request mailbox-wide access, send-mail permission, or mailbox modification permission.

In Microsoft Graph language, this is equivalent in spirit to reading only the current mailbox item, not broad mailbox access.

## What Version 1 Does

Version 1:

- Appears when reading an email
- Adds a ribbon button called **Analyze Email**
- Opens `taskpane.html`
- Loads Office.js
- Uses `Office.onReady()`
- Reads the current message body with `Office.context.mailbox.item.body.getAsync(...)`
- Prefers text body content
- Falls back to HTML body content and strips tags in JavaScript
- Sends the captured email content to `POST /api/analyze-email`
- Displays analysis cards in the task pane
- Lets the user copy the suggested reply

## Privacy

ToneWise does not save email content. Version 1 sends the current email content to the local FastAPI backend only for analysis. The backend does not use a database and should not log full message bodies.

If `OPENAI_API_KEY` is configured, the backend sends the email content to OpenAI for analysis. If no key is configured, the backend returns a mock response for development.
