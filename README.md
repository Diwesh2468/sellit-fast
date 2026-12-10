# Sellit.com

A prototype second-hand fashion marketplace with a Caribbean beach theme.

Buyers can browse a feed of listings, filter by category, size and price, like items, follow sellers, make offers, message sellers and check out. Sellers can sign up, post items with a photo, and manage their shop.

## Run it

It is a single static page with no build step. Open `index.html` in a browser, or serve the folder with any static host such as GitHub Pages.

Demo login: `demo@sellit.test` / `demo123`

## Prototype limits

- Accounts, listings, likes, messages and orders are saved in the visitor's own browser (localStorage). Nothing is shared between visitors.
- Passwords are stored in plain text in that browser. Do not use real passwords.
- Checkout takes no payment, and seller replies in messages are automatic demo replies.

A real launch would need a backend for accounts and listings, secure password handling, and a payment provider.
