# TempInbox

TempInbox is a web application for creating disposable email addresses and reading incoming messages in a browser. It connects to [Mail.tm](https://mail.tm/) to create and manage inboxes. No TempInbox account or sign-up is required.

Use a temporary address when you want to receive a one-off message, such as a sign-up confirmation or verification code, without sharing your everyday email address. TempInbox receives email; it does not send email.

> **Important:** TempInbox is intended for temporary, non-sensitive use. Do not use it for important accounts, confidential information, financial services, or messages you need to keep. Mailboxes are provided by Mail.tm, and their availability and retention are subject to that service. Anyone with access to an address may be able to receive messages sent to it.

## Features

- Generate a random temporary email address, or choose a username and an available Mail.tm domain. Custom usernames must start with a letter, may contain numbers afterward, and are limited to 32 characters.
- Copy the address and view incoming messages in the app.
- Automatically check for new messages every 10 seconds, with a manual refresh option. Automatic checks pause while the browser tab is hidden.
- View message sender, recipient, subject, date, and message content. Opening a message marks it as read.
- Render HTML email in a sandboxed frame after sanitizing it. Remote images are blocked by default and can be enabled for an individual message.
- Deactivate an address from the app to delete its Mail.tm account.

## How it works

1. Choose **Random** to generate an address automatically, or **Custom** to enter a username and select an available domain.
2. TempInbox asks Mail.tm for an account, creates a password, and authenticates with the service.
3. The app keeps the address and session credentials in the current browser tab's `sessionStorage` so it can access the inbox. They are not stored in a TempInbox user account or database.
4. The app retrieves the inbox through its same-origin `/api/mail` proxy and checks for messages every 10 seconds while the tab is visible. You can also refresh manually.
5. Select a message to load its full content. HTML is sanitized and displayed in an isolated frame; remote images remain blocked unless you choose **Show images**.

Closing the browser tab clears the saved browser session and TempInbox will no longer have those credentials to access the inbox. Creating another address while one is active replaces the address saved in this tab, so you lose access to the old inbox from this tab. To explicitly delete the active Mail.tm account, use **Deactivate** and confirm. Switching addresses is not the same as deactivating the previous account; its availability and cleanup are controlled by Mail.tm.

## Getting started

### Requirements

- Node.js and npm
- A network connection to Mail.tm

### Install and run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production build

```bash
npm run build
npm run preview
```

The preview command serves the production build locally. For deployment, use a hosting/runtime environment compatible with the project's TanStack Start and Nitro setup.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server on port 3000. |
| `npm run build` | Create a production build. |
| `npm run preview` | Preview the production build locally. |
| `npm test` | Run the Vitest test suite. |
| `npm run lint` | Run ESLint. |
| `npm run check` | Check formatting with Prettier. |
| `npm run format` | Format files with Prettier and apply ESLint fixes. |
| `npm run generate-routes` | Regenerate TanStack Router's file-based route tree. |

## Project structure

```text
public/
  favicon.svg             Browser-tab icon
src/
  components/
    AddressCreator.tsx    Random and custom address creation UI
    MessageBody.tsx       Sanitized, sandboxed email content display
    TypewriterHeadline.tsx
    ui/                   Shared UI components
  hooks/
    useTempInbox.ts       Inbox session, polling, messages, and actions
  lib/
    mailtm.ts             Typed Mail.tm API client and validation
  routes/
    index.tsx             Main TempInbox page
    api/mail/$.ts         Allowlisted same-origin proxy to api.mail.tm
  router.tsx              TanStack Router configuration
```

The app is built with React, TypeScript, TanStack Start/Router, Vite, Tailwind CSS, and Nitro. Mail.tm API requests are made through the server route in `src/routes/api/mail/$.ts`, which only allows the specific account, token, domain, and message operations used by the app.

## Privacy and limitations

- Mail.tm is the email provider. Address creation, inbox contents, and message delivery depend on its service and policies.
- TempInbox stores the active session in browser `sessionStorage`; do not treat that as secure long-term storage or share the browser session with others.
- A disposable address is not a private or reliable substitute for a personal mailbox. Do not use it for password recovery or anything where continued access matters.
- Remote images in HTML emails are blocked by default because loading them can disclose information to the image host. Enabling them may expose your IP address or other request metadata to that host.
- Availability of custom usernames and domains depends on Mail.tm.

## License

No license is currently specified in this repository.
