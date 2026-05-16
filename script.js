document.addEventListener('DOMContentLoaded', function() {
    var navHtml = '<nav>' +
        '<a href="index.html">Home</a>' +
        '<a href="products.html">Products</a>' +
        '<a href="cart.html">Cart</a>' +
        '<a href="login.html">Login</a>' +
        '<a href="contact.html">Contact</a>' +
        '</nav>';

    var header = document.querySelector('header');
    if (!header) {
        header = document.createElement('header');
        document.body.insertBefore(header, document.body.firstChild);
    }
    var existingNav = header.querySelector('nav');
    if (existingNav) {
        existingNav.outerHTML = navHtml;
    } else {
        header.insertAdjacentHTML('beforeend', navHtml);
    }

    var shopBtn = document.getElementById('shopBtn');
    if (shopBtn) {
        shopBtn.addEventListener('click', function() {
            window.location.href = 'products.html';
        });
    }

    // --- Utilities ---
    const CART_KEY = 'ecom_cart_v1';

    function parsePrice(text) {
        if (!text) return 0;
        var cleaned = text.toString().replace(/[^0-9.]/g, '');
        var v = parseFloat(cleaned);
        return isNaN(v) ? 0 : v;
    }

    function formatPrice(n) { return '₹' + Math.round(n); }

    // --- Cart persistence ---
    const USE_SERVER_CART = false; // set true to enable PHP-backed cart at /api/cart.php

    function getCart() {
        try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; }
    }

    function saveCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }

    function findIndexById(cart, id) {
        return cart.findIndex(function(it) { return it.id === id; });
    }

    async function serverRequest(action, payload) {
        try {
            var url = 'api/cart.php' + (action ? '?action=' + encodeURIComponent(action) : '');
            var res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            });
            if (!res.ok) throw new Error('Server returned ' + res.status);
            return await res.json();
        } catch (err) {
            console.error('Cart server error:', err);
            return { success: false, error: String(err) };
        }
    }

    async function serverGetCart() {
        try {
            var res = await fetch('api/cart.php');
            if (!res.ok) throw new Error('Server returned ' + res.status);
            var j = await res.json();
            return j.cart || [];
        } catch (err) {
            console.error('serverGetCart error', err);
            return [];
        }
    }

    async function serverAddToCartItem(product) {
        return serverRequest('add', product);
    }

    async function serverUpdateCartItemQty(id, qty) {
        return serverRequest('update', { id: id, qty: qty });
    }

    async function serverRemoveCartItem(id) {
        return serverRequest('remove', { id: id });
    }

    function updateCartCountBadge() {
        var cartLink = document.querySelector('nav a[href="cart.html"]');
        if (!cartLink) return;
        if (USE_SERVER_CART) {
            serverGetCart().then(function(cart){
                var count = cart.reduce(function(s, it){ return s + (it.qty || 0); }, 0);
                cartLink.textContent = 'Cart' + (count ? ' (' + count + ')' : '');
            });
            return;
        }
        var cart = getCart();
        var count = cart.reduce(function(s, it){ return s + (it.qty || 0); }, 0);
        cartLink.textContent = 'Cart' + (count ? ' (' + count + ')' : '');
    }

    function showAddedFlash(name) {
        var flash = document.createElement('div');
        flash.style.position = 'fixed';
        flash.style.right = '16px';
        flash.style.bottom = '16px';
        flash.style.background = 'rgba(0,0,0,0.8)';
        flash.style.color = '#fff';
        flash.style.padding = '8px 12px';
        flash.style.borderRadius = '6px';
        flash.style.zIndex = 9999;
        flash.textContent = (name || 'Product') + ' added to cart';
        document.body.appendChild(flash);
        setTimeout(function(){ try{ document.body.removeChild(flash); }catch(e){} }, 1200);
    }

    function addToCartItem(product) {
        if (USE_SERVER_CART) {
            serverAddToCartItem(product).then(function(resp){
                if (resp && resp.success) {
                    updateCartCountBadge();
                    if (document.getElementById('cartItems')) renderCart();
                    showAddedFlash(product.name);
                } else {
                    // fallback to local
                    console.warn('Server add failed, falling back to local:', resp && resp.error);
                    var cart = getCart();
                    var idx = findIndexById(cart, product.id);
                    if (idx >= 0) cart[idx].qty = (cart[idx].qty || 0) + (product.qty || 1);
                    else cart.push({ id: product.id, name: product.name, price: Number(product.price || 0), qty: product.qty || 1, image: product.image || '' });
                    saveCart(cart);
                    updateCartCountBadge();
                    if (document.getElementById('cartItems')) renderCart();
                    showAddedFlash(product.name);
                }
            });
            return;
        }

        var cart = getCart();
        var idx = findIndexById(cart, product.id);
        if (idx >= 0) {
            cart[idx].qty = (cart[idx].qty || 0) + (product.qty || 1);
        } else {
            cart.push({ id: product.id, name: product.name, price: Number(product.price || 0), qty: product.qty || 1, image: product.image || '' });
        }
        saveCart(cart);
        updateCartCountBadge();
        if (document.getElementById('cartItems')) renderCart();
        showAddedFlash(product.name);
    }

    function updateCartItemQty(id, qty) {
        if (USE_SERVER_CART) {
            serverUpdateCartItemQty(id, qty).then(function(resp){
                if (resp && resp.success) {
                    updateCartCountBadge();
                    if (document.getElementById('cartItems')) renderCart();
                } else {
                    console.warn('Server update failed, falling back to local:', resp && resp.error);
                    var cart = getCart();
                    var idx = findIndexById(cart, id);
                    if (idx >= 0) {
                        if (qty <= 0) cart.splice(idx, 1);
                        else cart[idx].qty = qty;
                        saveCart(cart);
                        updateCartCountBadge();
                    }
                }
            });
            return;
        }

        var cart = getCart();
        var idx = findIndexById(cart, id);
        if (idx >= 0) {
            if (qty <= 0) cart.splice(idx, 1);
            else cart[idx].qty = qty;
            saveCart(cart);
            updateCartCountBadge();
        }
    }

    function removeCartItem(id) {
        if (USE_SERVER_CART) {
            serverRemoveCartItem(id).then(function(resp){
                if (resp && resp.success) {
                    updateCartCountBadge();
                    if (document.getElementById('cartItems')) renderCart();
                } else {
                    console.warn('Server remove failed, falling back to local:', resp && resp.error);
                    var cart = getCart();
                    var idx = findIndexById(cart, id);
                    if (idx >= 0) {
                        cart.splice(idx, 1);
                        saveCart(cart);
                        updateCartCountBadge();
                    }
                }
            });
            return;
        }

        var cart = getCart();
        var idx = findIndexById(cart, id);
        if (idx >= 0) {
            cart.splice(idx, 1);
            saveCart(cart);
            updateCartCountBadge();
        }
    }

    // --- Cart rendering / UI ---
    function recalcTableTotal() {
        var container = document.querySelector('.cart-container');
        var rows = container ? container.querySelectorAll('table tr[data-price]') : document.querySelectorAll('table tr[data-price]');
        var total = 0;
        rows.forEach(function(r) {
            var price = parseFloat(r.getAttribute('data-price')) || 0;
            var qtyEl = r.querySelector('.qty-value') || r.querySelector('.qty');
            var qty = 0;
            if (qtyEl) {
                qty = parseInt(qtyEl.textContent || qtyEl.value, 10) || 0;
            } else {
                qty = 1;
            }
            total += price * qty;
        });
        var totalEl = document.getElementById('cartTotalAmount') || document.getElementById('cart-total');
        if (totalEl) totalEl.textContent = formatPrice(total);
    }

    function renderCart() {
        var tbody = document.getElementById('cartItems');
        if (!tbody) return;
        var cart = getCart();
        tbody.innerHTML = '';
        if (!cart.length) {
            var trEmpty = document.createElement('tr');
            var td = document.createElement('td');
            td.colSpan = 4; td.style.textAlign = 'center'; td.textContent = 'Your cart is empty';
            trEmpty.appendChild(td);
            tbody.appendChild(trEmpty);
            recalcTableTotal();
            return;
        }
        cart.forEach(function(item){
            var tr = document.createElement('tr');
            tr.setAttribute('data-price', item.price);
            if (item.id) tr.dataset.id = item.id;

            var tdName = document.createElement('td');
            var imgEl = document.createElement('img');
            imgEl.src = item.image || '';
            imgEl.alt = item.name || '';
            imgEl.className = 'cart-item-image';
            imgEl.style.width = '60px'; imgEl.style.height = '60px'; imgEl.style.objectFit = 'cover'; imgEl.style.marginRight = '8px';
            tdName.appendChild(imgEl);
            var nameSpan = document.createElement('span'); nameSpan.textContent = item.name; tdName.appendChild(nameSpan);
            var tdPrice = document.createElement('td'); tdPrice.textContent = formatPrice(item.price);
            var tdQty = document.createElement('td'); tdQty.className = 'qty';
            tdQty.innerHTML = '<button class="qty-decrease" aria-label="Decrease quantity">-</button> <span class="qty-value">' + (item.qty || 1) + '</span> <button class="qty-increase" aria-label="Increase quantity">+</button>';
            var tdAction = document.createElement('td');
            var rem = document.createElement('button'); rem.className = 'remove-btn'; rem.textContent = 'Remove'; tdAction.appendChild(rem);

            tr.appendChild(tdName); tr.appendChild(tdPrice); tr.appendChild(tdQty); tr.appendChild(tdAction);
            tbody.appendChild(tr);
        });
        recalcTableTotal();
    }

    // Delegate cart actions (increase / decrease / remove) and keep storage in sync
    function wireCartActions() {
        var container = document.querySelector('.cart-container');
        if (!container) return;
        container.addEventListener('click', function(e) {
            var inc = e.target.closest('.qty-increase');
            var dec = e.target.closest('.qty-decrease');
            var rem = e.target.closest('.remove-btn');
            if (!(inc || dec || rem)) return;
            e.preventDefault();
            if (rem) {
                var row = rem.closest('tr[data-price]');
                if (row) {
                    var id = row.dataset.id;
                    removeCartItem(id);
                    row.parentNode.removeChild(row);
                    recalcTableTotal();
                }
                return;
            }
            var button = inc || dec;
            var row = button.closest('tr[data-price]');
            if (!row) return;
            var id = row.dataset.id;
            var qtySpan = row.querySelector('.qty-value');
            var qty = parseInt(qtySpan.textContent, 10) || 0;
            if (inc) qty++;
            if (dec) qty--;
            if (qty <= 0) {
                removeCartItem(id);
                row.parentNode.removeChild(row);
            } else {
                qtySpan.textContent = qty;
                updateCartItemQty(id, qty);
            }
            recalcTableTotal();
        });
    }

    // Wire add-to-cart buttons (delegated)
    function wireAddToCartClicks() {
        document.addEventListener('click', function(e) {
            var addBtn = e.target.closest('.add-to-cart');
            if (!addBtn) return;
            e.preventDefault();
            var card = addBtn.closest('.card') || addBtn.closest('.product') || addBtn.closest('section') || addBtn.parentElement;
            var nameEl = card ? card.querySelector('h3') : null;
            var priceEl = card ? card.querySelector('p') : null;
            var name = (nameEl && nameEl.textContent.trim()) || addBtn.dataset.name || addBtn.getAttribute('data-name') || 'Product';
            var price = parsePrice((priceEl && priceEl.textContent) || addBtn.dataset.price || addBtn.getAttribute('data-price') || '0');
            var id = addBtn.dataset.id || 'p-' + name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
            var imgEl = card ? card.querySelector('img') : null;
            var image = imgEl ? (imgEl.src || imgEl.getAttribute('src')) : (addBtn.dataset.image || addBtn.getAttribute('data-image') || '');
            addToCartItem({ id: id, name: name, price: price, image: image });
        });
    }

    wireCartActions();
    wireAddToCartClicks();

    // --- Checkout / Ordering ---
    // Navigate to checkout when checkout button clicked
    document.addEventListener('click', function(e){
        var btn = e.target.closest('.checkout-btn');
        if (!btn) return;
        e.preventDefault();
        window.location.href = 'checkout.html';
    });

    function renderCheckout() {
        var tbody = document.getElementById('checkoutItems');
        if (!tbody) return;
        var cart = getCart();
        tbody.innerHTML = '';
        if (!cart.length) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center">Your cart is empty</td></tr>';
            var totalElEmpty = document.getElementById('checkoutTotal') || document.getElementById('checkout-total');
            if (totalElEmpty) totalElEmpty.textContent = formatPrice(0);
            return;
        }
        cart.forEach(function(item){
            var tr = document.createElement('tr');
            tr.setAttribute('data-price', item.price);
            var tdName = document.createElement('td'); tdName.textContent = item.name;
            var tdQty = document.createElement('td'); tdQty.textContent = item.qty || 1;
            var tdPrice = document.createElement('td'); tdPrice.textContent = formatPrice((item.price||0) * (item.qty||1));
            tr.appendChild(tdName); tr.appendChild(tdQty); tr.appendChild(tdPrice);
            tbody.appendChild(tr);
        });
        var total = cart.reduce(function(s,it){ return s + ((it.price||0) * (it.qty||1)); }, 0);
        var totalEl = document.getElementById('checkoutTotal') || document.getElementById('checkout-total');
        if (totalEl) totalEl.textContent = formatPrice(total);
    }

    function wireCheckoutForm() {
        var form = document.getElementById('checkoutForm');
        if (!form) return;
        form.addEventListener('submit', function(e){
            e.preventDefault();
            var name = (form.querySelector('[name="name"]') || {}).value || '';
            var email = (form.querySelector('[name="email"]') || {}).value || '';
            var address = (form.querySelector('[name="address"]') || {}).value || '';
            var city = (form.querySelector('[name="city"]') || {}).value || '';
            var postal = (form.querySelector('[name="postal"]') || {}).value || '';
            var payment = (form.querySelector('[name="payment"]') || {}).value || 'COD';
            if (!name || !email || !address) {
                alert('Please fill name, email and address');
                return;
            }
            var cart = getCart();
            if (!cart.length) { alert('Your cart is empty'); return; }
            var total = cart.reduce(function(s,it){ return s + ((it.price||0) * (it.qty||1)); }, 0);
            var order = {
                id: 'ORD' + Date.now(),
                created: new Date().toISOString(),
                items: cart,
                total: total,
                customer: { name: name, email: email, address: address, city: city, postal: postal },
                payment: payment
            };
            try {
                var orders = JSON.parse(localStorage.getItem('ecom_orders') || '[]');
            } catch (e) { orders = []; }
            orders.push(order);
            localStorage.setItem('ecom_orders', JSON.stringify(orders));
            // clear cart
            saveCart([]);
            updateCartCountBadge();
            // store last order id for confirmation
            localStorage.setItem('ecom_last_order_id', order.id);
            // redirect to success page
            window.location.href = 'order-success.html';
        });
    }


    // render cart if on cart page, or render checkout if on checkout page, then update badge
    if (document.getElementById('cartItems')) renderCart();
    if (document.getElementById('checkoutItems')) { renderCheckout(); wireCheckoutForm(); }
    updateCartCountBadge();
});