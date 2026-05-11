# Design Token Manager (DTM)

A WordPress plugin that centralizes your design tokens, colors, typography, and spacing, and injects them as CSS custom properties across your entire site. Built with a native **Beaver Builder integration** that brings your token library directly into the page editor.

---

## Features

- **Token Management**, Define and organize colors, font families, font sizes, and spacing values from a single admin panel.
- **CSS Variables Injection**: All tokens are automatically output as CSS custom properties (`--dtm-*`) in the `<head>` on every page, keeping your design system in sync site-wide.
- **Utility Classes**: Each token generates ready-to-use utility classes (e.g. `.dtm-text-color-primary`, `.dtm-bg-space-md`) so you can apply tokens directly in markup.
- **Beaver Builder Integration**: A floating DTM panel appears inside the BB editor toolbar, letting you browse and reference your tokens without leaving the page.
- **BB Global Colors Sync**: Color tokens are registered as Beaver Builder Global Colors, making them available in every BB module's native color picker automatically.

---

## File Structure

```
design-token-manager/
│
├── design-token-manager.php          ← Plugin entry point
│                                        Registers constants, defaults, REST API,
│                                        admin menu, CSS injection, and loads BB integration
│
├── build/                             ← Compiled React admin UI
│   ├── index.js
│   ├── index.asset.php
│   └── style-index.css
│
└── bb-integration/                    ← Beaver Builder integration layer
    ├── class-dtm-bb-integration.php   ← Hooks, asset enqueue, panel HTML, global color sync
    ├── dtm-bb-panel.css               ← Panel styles
    └── dtm-bb-panel.js                ← Panel interactivity & token application logic
```

---

## Requirements

- WordPress 6.0+
- PHP 7.4+
- Beaver Builder 2.9+ *(optional, required for editor integration)*

---

## Installation

1. Upload the `design-token-manager/` folder to `/wp-content/plugins/`.
2. Activate the plugin from **Plugins → Installed Plugins**.
3. Go to **Design Tokens** in the WordPress admin menu to configure your tokens.
4. If Beaver Builder is active, open any page in the BB editor, the DTM panel will appear in the editor toolbar automatically.

---

## How It Works

1. **Define tokens** in the admin panel (colors, typography, spacing).
2. DTM saves them to the database and outputs them as CSS variables on the frontend:
   ```css
   :root {
     --dtm-color-primary: #3a86ff;
     --dtm-font-heading: 'Playfair Display', serif;
     --dtm-space-md: 1.5rem;
   }
   ```
3. Use them anywhere in your CSS or via generated utility classes:
   ```html
   <h1 class="dtm-text-color-primary dtm-font-heading">Hello World</h1>
   ```
4. Inside Beaver Builder, your color tokens appear directly in module color pickers, no copy-pasting hex values.

---

## REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/wp-json/dtm/v1/tokens` | Retrieve all saved tokens |
| `POST` | `/wp-json/dtm/v1/tokens` | Save updated tokens |
