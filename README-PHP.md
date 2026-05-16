PHP cart API — quick start

1) Prerequisites
- You need PHP installed and available on your PATH. Run `php -v` to verify.

2) Start the built-in PHP server (from project root)

PowerShell / Command Prompt:

```powershell
cd "C:\Users\gsgay\OneDrive\Documents\Ecommerce website"
php -S localhost:8000
```

3) Test
- Open http://localhost:8000/index.html in your browser.
- The client code can use the server cart API at `/api/cart.php`.

4) Enable server-backed cart in the client
- Open `script.js` and set `USE_SERVER_CART` to `true` (near the top of the file).

Notes
- The API is implemented at `api/cart.php` and stores the cart in PHP session.
- If you prefer local (browser) storage, keep `USE_SERVER_CART=false`.
