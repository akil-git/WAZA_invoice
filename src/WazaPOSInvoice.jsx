/*
Waza POS Invoice Generator — single-file React component (Option 2: styled POS receipt)

Features in this file:
- Static logo shown at top (place your logo at public/waza-logo.png) and also allows upload
- Brand name "WAZA — The Weave of Luxury" under logo
- Static shop address: Ameen Centre, 3rd Floor, Shop-20, Lalkhan Bazar, Chittagong
- Product catalog preloaded and persisted in localStorage (add new products and they're saved)
- Auto-incrementing invoice number stored in localStorage (WZ-0001...)
- Percentage discount field applied to subtotal
- Payment type selector (Cash / Card / bKash)
- Thermal-friendly print layout (designed for 80mm/58mm) but slightly styled (centered logo, dividers)
- Print button uses browser print dialog — choose your POS printer and paper width

How to use:
1. Create a React app:
   npx create-react-app waza-invoice
   cd waza-invoice
2. (Optional) Install Tailwind or remove Tailwind classes. Component uses Tailwind for quick styling; if you don't use Tailwind, basic layout still works but styling will be different.
3. Save this file as src/WazaPOSInvoice.jsx
4. Put your provided logo file into public/waza-logo.png (or upload it inside the app using the Logo upload field and click Save Logo to make it static)
5. In src/App.js import and render this component.
6. Run: npm start

Notes:
- Products, invoice counter, and settings persist in localStorage.
- For automatic direct printer integration (ESC/POS) we can add a backend or use a native bridge.

*/

import React, { useEffect, useRef, useState } from 'react';

export default function WazaPOSInvoice() {
  // Static shop info
  const SHOP = {
    name: 'WAZA',
    subtitle: 'THE WEAVE OF LUXURY',
    addressLine1: 'Ameen Centre, 3rd Floor, Shop-20',
    addressLine2: 'Lalkhan Bazar, Chittagong',
    phone: ''
  };

  // LocalStorage keys
  const COUNTER_KEY = 'waza_invoice_counter';
  const PRODUCTS_KEY = 'waza_products_v1';
  const LOGO_KEY = 'waza_logo_dataurl';

  // Default products
  const defaultProducts = [
    { id: 'p-farshi', name: 'Farshi Set -(2 piece)', price: 2200 },
    { id: 'p-gulbahar', name: 'Gulbahar -(2piece)', price: 1900 },
    { id: 'p-black', name: 'Black kaftan tie die -(2piece)', price: 2800 },
    { id: 'p-orange', name: 'Orange co-ord set -(2piece)', price: 1200 },
    { id: 'p-brown', name: 'Brown Co-ord set -(2piece)', price: 1200 },
    { id: 'p-purple', name: 'Purple co-ord set -(2 piece)', price: 1200 }
  ];

  // Load products from localStorage or defaults
  const [products, setProducts] = useState(() => {
    try {
      const raw = localStorage.getItem(PRODUCTS_KEY);
      return raw ? JSON.parse(raw) : defaultProducts;
    } catch (e) {
      return defaultProducts;
    }
  });

  // Logo: try localStorage first, else fallback to public/waza-logo.png
  const [logoDataUrl, setLogoDataUrl] = useState(() => {
    try {
      const raw = localStorage.getItem(LOGO_KEY);
      return raw || '';
    } catch (e) {
      return '/waza-logo.png';
    }
  });

  // Invoice state
  const [invoiceNumber, setInvoiceNumber] = useState(() => {
    const raw = localStorage.getItem(COUNTER_KEY);
    const n = raw ? Number(raw) : 0;
    return `WZ-${String(n).padStart(4, '0')}`;
  });
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(() => new Date().toLocaleTimeString());
  const [clientName, setClientName] = useState('');
  const [items, setItems] = useState([]); // {name, qty, price}
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentType, setPaymentType] = useState('Cash');
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(products.length ? products[0].id : '');
  const receiptRef = useRef();

  useEffect(() => {
    // Keep invoice number synced in case counter changes elsewhere
    const raw = localStorage.getItem(COUNTER_KEY);
    const n = raw ? Number(raw) : 0;
    setInvoiceNumber(`WZ-${String(n).padStart(4, '0')}`);
  }, []);

  // Persist products when changed
  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    } catch (e) {}
  }, [products]);

  function incrementCounterAndNewInvoice() {
    const raw = localStorage.getItem(COUNTER_KEY);
    const n = raw ? Number(raw) : 0;
    const next = n + 1;
    localStorage.setItem(COUNTER_KEY, String(next));
    setInvoiceNumber(`WZ-${String(next).padStart(4, '0')}`);
    setDate(new Date().toISOString().slice(0, 10));
    setTime(new Date().toLocaleTimeString());
    setClientName('');
    setItems([]);
    setDiscountPercent(0);
    setPaymentType('Cash');
  }

  function addProductToCatalog() {
    if (!newProductName || !newProductPrice) return;
    const id = `p-${Date.now()}`;
    const p = { id, name: newProductName, price: Number(newProductPrice) };
    const next = [...products, p];
    setProducts(next);
    setNewProductName('');
    setNewProductPrice('');
    setSelectedProductId(id);
  }

  function addSelectedProductToInvoice() {
    const prod = products.find(p => p.id === selectedProductId);
    if (!prod) return;
    const existingIndex = items.findIndex(it => it.name === prod.name);
    if (existingIndex >= 0) {
      const c = [...items];
      c[existingIndex].qty += 1;
      setItems(c);
    } else {
      setItems([...items, { name: prod.name, qty: 1, price: prod.price }]);
    }
  }

  function updateItem(i, field, value) {
    const c = [...items];
    if (field === 'name') c[i].name = value;
    if (field === 'qty') c[i].qty = Number(value) || 0;
    if (field === 'price') c[i].price = Number(value) || 0;
    setItems(c);
  }

  function removeItem(i) {
    const c = items.filter((_, idx) => idx !== i);
    setItems(c);
  }

  function subtotal() {
    return items.reduce((s, it) => s + (Number(it.qty)||0) * (Number(it.price)||0), 0);
  }

  function discountAmount() {
    return (subtotal() * (Number(discountPercent)||0)) / 100;
  }

  function total() {
    return subtotal() - discountAmount();
  }

  function handleLogoUpload(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        localStorage.setItem(LOGO_KEY, reader.result);
      } catch (err) {}
      setLogoDataUrl(reader.result);
    };
    reader.readAsDataURL(f);
  }

  function saveLogoAsStatic() {
    // If user uploaded logoDataUrl is in state it is already saved in localStorage by upload handler
    alert('Logo saved as shop default. It will appear on invoices and persist across sessions.');
  }

  function handlePrint() {
    // Update date/time before print
    setDate(new Date().toISOString().slice(0, 10));
    setTime(new Date().toLocaleTimeString());
    // Open print dialog
    window.print();
  }

  return (
    <div className="p-4 max-w-3xl mx-auto font-sans">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Waza POS — Invoice</h2>
        <div className="space-x-2">
          <button className="px-3 py-1 border rounded bg-white" onClick={incrementCounterAndNewInvoice}>New Invoice</button>
          <button className="px-3 py-1 border rounded bg-white" onClick={handlePrint}>Print Invoice</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div className="md:col-span-2 space-y-2">
          <div className="flex gap-2">
            <input className="p-2 border rounded flex-1" value={invoiceNumber} onChange={e=>setInvoiceNumber(e.target.value)} />
            <input type="date" className="p-2 border rounded" value={date} onChange={e=>setDate(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <input className="p-2 border rounded flex-1" placeholder="Customer name (optional)" value={clientName} onChange={e=>setClientName(e.target.value)} />
            <select className="p-2 border rounded w-48" value={paymentType} onChange={e=>setPaymentType(e.target.value)}>
              <option>Cash</option>
              <option>Card</option>
              <option>bKash</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm">Logo (optional)</label>
          <input type="file" accept="image/*" onChange={handleLogoUpload} className="block" />
          <button className="px-2 py-1 border rounded mt-1" onClick={saveLogoAsStatic}>Save Logo</button>
        </div>
      </div>

      <div className="mb-4 p-3 border rounded bg-white">
        <div className="flex items-center gap-2 mb-2">
          <select className="p-2 border rounded flex-1" value={selectedProductId} onChange={e=>setSelectedProductId(e.target.value)}>
            {products.map(p => (
              <option key={p.id} value={p.id}>{p.name} — TK {p.price}</option>
            ))}
          </select>
          <button className="px-3 py-1 border rounded" onClick={addSelectedProductToInvoice}>Add to invoice</button>
        </div>

        <div className="mb-2 text-sm font-medium">Add new product</div>
        <div className="flex gap-2">
          <input className="p-2 border rounded flex-1" placeholder="Product name" value={newProductName} onChange={e=>setNewProductName(e.target.value)} />
          <input className="p-2 border rounded w-36" placeholder="Price TK" value={newProductPrice} onChange={e=>setNewProductPrice(e.target.value)} />
          <button className="px-3 py-1 border rounded" onClick={addProductToCatalog}>Save product</button>
        </div>
      </div>

      <div className="mb-4">
        <div className="font-semibold mb-2">Invoice items</div>
        <div className="space-y-2">
          {items.length === 0 && <div className="text-sm text-gray-600">No items added.</div>}
          {items.map((it, idx) => (
            <div key={idx} className="flex items-center gap-2 p-2 border rounded bg-white">
              <input className="flex-1 p-1" value={it.name} onChange={e=>updateItem(idx,'name',e.target.value)} />
              <input className="w-20 p-1 text-right" type="number" value={it.qty} onChange={e=>updateItem(idx,'qty',e.target.value)} min="0" />
              <input className="w-32 p-1 text-right" type="number" value={it.price} onChange={e=>updateItem(idx,'price',e.target.value)} min="0" />
              <div className="w-28 text-right font-semibold">TK {((it.qty||0)*(it.price||0)).toFixed(2)}</div>
              <button className="px-2 py-1 border rounded" onClick={()=>removeItem(idx)}>Remove</button>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-4 p-3 border rounded bg-white">
        <div className="flex gap-2 items-center mb-2">
          <label className="w-36">Discount (%)</label>
          <input className="p-2 border rounded w-32" type="number" value={discountPercent} onChange={e=>setDiscountPercent(e.target.value)} min="0" max="100" />
        </div>

        <div className="flex justify-between text-sm">
          <div>Subtotal</div>
          <div>TK {subtotal().toFixed(2)}</div>
        </div>
        <div className="flex justify-between text-sm">
          <div>Discount ({discountPercent}%)</div>
          <div>- TK {discountAmount().toFixed(2)}</div>
        </div>
        <div className="flex justify-between text-lg font-bold mt-2">
          <div>Total</div>
          <div>TK {total().toFixed(2)}</div>
        </div>
      </div>

      {/* Preview receipt for printing */}
      <div className="mx-auto" style={{ width: 360 }}>
       <div ref={receiptRef} className="p-3 bg-white receipt-print" style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: 12 }}>


          {/* Logo & shop name */}
          <div style={{ textAlign: 'center' }}>
            <img src={logoDataUrl} alt="Waza logo" style={{ maxHeight: 60, objectFit: 'contain', margin: '0 auto' }} onError={(e)=>{ e.target.src = '/waza-logo.png'; }} />
            <div style={{ fontWeight: 800, letterSpacing: 1, marginTop: 6 }}>{SHOP.name}</div>
            <div style={{ fontSize: 11 }}>{SHOP.subtitle}</div>
            <div style={{ fontSize: 11, marginTop: 4 }}>{SHOP.addressLine1}</div>
            <div style={{ fontSize: 11 }}>{SHOP.addressLine2}</div>
          </div>

          <div style={{ borderTop: '1px solid #ccc', marginTop: 10, marginBottom: 10 }} />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>Invoice</div>
            <div>{invoiceNumber}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>Date</div>
            <div>{date} {time}</div>
          </div>
          {clientName && (
            <div style={{ marginTop: 6 }}>
              <div>Customer: {clientName}</div>
            </div>
          )}

          <div style={{ borderTop: '1px dashed #ccc', marginTop: 8, marginBottom: 8 }} />

          <div>
            {items.map((it, i) => (
              <div key={i} style={{ marginBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ maxWidth: '60%' }}>{it.name}</div>
                  <div>{it.qty} x TK {it.price.toFixed(2)}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <div></div>
                  <div>TK {((it.qty||0)*(it.price||0)).toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px dashed #ccc', marginTop: 6, marginBottom: 6 }} />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>Subtotal</div>
            <div>TK {subtotal().toFixed(2)}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>Discount ({discountPercent}%)</div>
            <div>- TK {discountAmount().toFixed(2)}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginTop: 6 }}>
            <div>Total</div>
            <div>TK {total().toFixed(2)}</div>
          </div>

          <div style={{ marginTop: 8, textAlign: 'center', fontSize: 12 }}>
            Payment: {paymentType}
          </div>

          <div style={{ marginTop: 10, textAlign: 'center', fontSize: 11 }}>{'Thank you for shopping at WAZA!'}</div>
          <div style={{ marginTop: 6, textAlign: 'center', fontSize: 10 }}>--- CUSTOMER COPY ---</div>

        </div>
      </div>



     <style>{`
  @media print {
    body * {
      visibility: hidden !important;
    }
    .receipt-print, .receipt-print * {
      visibility: visible !important;
    }
    .receipt-print {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
    }
    @page {
      size: 80mm auto;
      margin: 0;
    }
  }
`}</style>


    </div>
  );
}
