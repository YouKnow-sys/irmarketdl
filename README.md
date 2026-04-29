# irmarketdl

A small Tauri app for searching Iranian Android markets and downloading APK files.

It uses `irmkclient` to work with Cafe Bazaar and Myket.

## Features

- Search apps in Bazaar and Myket
- View app details, screenshots, metadata, and permissions
- Choose ABI and download APK files
- Copy download links
- English and Persian UI
- Desktop first, with Android support coming later

## Development

Install dependencies:

```bash
bun install
```

Run the desktop app:

```bash
bun run tauri dev
```

Build frontend:

```bash
bun run build
```

Build desktop release:

```bash
bun run tauri build
```

## Android

Android is planned but not supported at the moment
