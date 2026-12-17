import { useEffect, useRef, useState } from 'react';
import BottomNav from '../../app/BottomNav.jsx';
import { takeFlash } from '../../app/flash.js';
import { navigate } from '../../app/router.jsx';
import { AlertIcon, CheckIcon, OfflineIcon } from '../../components/ui/icons.jsx';
import Button from '../../components/ui/Button.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import Toast from '../../components/ui/Toast.jsx';
import { CartBar, CartPanel, CartSheet, EmptyCartSheet, StockWarningSheet } from './components/Cart.jsx';
import { CatalogMessage, CatalogSkeleton, CategoryChips, ProductGrid, SearchBar } from './components/Catalog.jsx';
import KasirHeader from './components/KasirHeader.jsx';
import QuickInputPreview from './components/QuickInputPreview.jsx';
import WeightSheet from './components/WeightSheet.jsx';
import { useCart } from './hooks/useCart.js';
import { useCheckout } from './hooks/useCheckout.js';
import { useProducts } from './hooks/useProducts.js';
import { addQty, exceedsStock, findShortages, setQty } from './lib/cart.js';
import { num } from './lib/format.js';
import { isQuickInput } from './lib/quickInput.js';
import { useIsDesktop } from '../../lib/useMedia.js';

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

export default function KasirPage() {
  const { status, products, summary, stale, reload } = useProducts();
  const cart = useCart();
  const checkout = useCheckout({ cart, products, reload });
  const { sheet, setSheet, saving, error, setError, success, setSuccess, save } = checkout;
  const online = useOnline();
  const desktop = useIsDesktop();
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState(null);
  const [weighing, setWeighing] = useState(null);
  // Asked right when an item goes past its recorded stock, instead of only at save time.
  const [overStock, setOverStock] = useState(null); // { product, qty, apply }
  const confirmedOver = useRef(new Set()); // products the owner already said are on the shelf
  const [notice, setNotice] = useState(() => takeFlash()); // a message left by another screen before navigating here

  useEffect(() => {
    if (!success && !notice) return undefined;
    const timer = setTimeout(() => { setSuccess(null); setNotice(null); }, 4000);
    return () => clearTimeout(timer);
  }, [success, notice, setSuccess]);

  const favorites = products.filter((p) => p.isFavorite);
  const categories = [...new Set(products.map((p) => p.category))];
  const activeChip = chip ?? (favorites.length ? 'favorit' : 'semua');
  const chips = [
    { id: 'favorit', label: 'Favorit', count: favorites.length },
    { id: 'semua', label: 'Semua', count: products.length },
    ...categories.map((c) => ({ id: `cat:${c}`, label: c, count: products.filter((p) => p.category === c).length })),
  ];

  const term = query.trim();
  const quick = term !== '' && isQuickInput(term);
  const visible = term
    ? products.filter((p) => p.name.toLowerCase().includes(term.toLowerCase()))
    : products.filter((p) => activeChip === 'semua' || (activeChip === 'favorit' ? p.isFavorite : `cat:${p.category}` === activeChip));

  const addProduct = (name) => navigate(name ? `/produk/baru?nama=${encodeURIComponent(name)}` : '/produk/baru');

  const changeCart = (change) => {
    setError(null);
    setSuccess(null);
    cart.update(change);
  };
  const inCart = (id) => cart.lines.find((l) => l.productId === id)?.qty ?? 0;
  const guardStock = (product, qty, apply) => {
    if (exceedsStock(product, qty) && !confirmedOver.current.has(product.id)) setOverStock({ product, qty, apply });
    else apply();
  };
  const pick = (product) => {
    if (saving) return;
    if (product.isWeighed) setWeighing(product);
    else guardStock(product, inCart(product.id) + 1, () => changeCart((lines) => addQty(lines, product, 1)));
  };
  const changeQty = (id, qty) => {
    const apply = () => changeCart((lines) => setQty(lines, id, qty));
    const product = products.find((p) => p.id === id);
    if (qty > inCart(id)) guardStock(product, qty, apply); else apply();
  };

  let content;
  if (status === 'loading') content = <CatalogSkeleton />;
  else if (status === 'error') {
    content = <CatalogMessage title="Barang belum bisa dimuat" text="Periksa sinyal, lalu muat ulang. Keranjang terakhir tetap aman." actionLabel="Muat ulang" onAction={reload} />;
  } else if (!products.length) {
    content = <CatalogMessage title="Belum ada barang" text="Tambah 5 sampai 10 barang yang paling sering dibeli dulu. Sisanya bisa menyusul." actionLabel="Tambah barang pertama" onAction={() => addProduct()} />;
  } else if (quick) {
    content = (
      <QuickInputPreview key={term} text={term} products={products} onUnknown={addProduct}
        onAdd={(draft) => {
          if (saving) return; // keranjang terkunci; jangan buang teks yang diketik
          changeCart((lines) => draft.reduce((next, d) => addQty(next, products.find((p) => p.id === d.productId), d.qty), lines));
          setQuery('');
        }} />
    );
  } else if (term && !visible.length) {
    content = <CatalogMessage title={`“${term}” tidak ketemu`} text="Periksa ejaannya, atau tambahkan sebagai barang baru." actionLabel={`Tambah “${term}”`} onAction={() => addProduct(term)} secondLabel="Hapus pencarian" onSecond={() => setQuery('')} />;
  } else {
    content = (
      <>
        {!term && <CategoryChips chips={chips} active={activeChip} onSelect={setChip} />}
        {visible.length
          ? <ProductGrid products={visible} lines={cart.lines} onPick={pick} disabled={saving} />
          : <CatalogMessage title="Belum ada favorit" text="Pilih Semua untuk melihat seluruh barang." actionLabel="Lihat semua" onAction={() => setChip('semua')} />}
      </>
    );
  }

  const shortages = findShortages(cart.lines, products);

  return (
    <>
      <main className="mx-auto max-w-5xl space-y-3 px-4 pt-4 pb-56 lg:mr-[400px] lg:max-w-none lg:space-y-4 lg:px-8 lg:pt-7 lg:pb-12">
        <KasirHeader summary={summary} />
        <SearchBar value={query} onChange={setQuery} />
        {content}
      </main>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md space-y-2 lg:right-[400px] lg:bottom-6 lg:left-24 xl:left-60">
        <div className="space-y-2 px-3">
          {(!online || stale) && <Toast icon={OfflineIcon} title="Koneksi terputus" text="Keranjang tidak hilang." actionLabel="Muat ulang" onAction={reload} />}
          {success && <Toast icon={CheckIcon} {...success} />}
          {notice && <Toast icon={CheckIcon} title={notice.title} text={notice.text} />}
          {cart.lines.length > 0 && !quick && !desktop && (
            <CartBar lines={cart.lines} saving={saving} onOpen={() => setSheet('cart')} onSave={() => save()} />
          )}
        </div>
        <div className="lg:hidden"><BottomNav /></div>
      </div>

      <CartPanel lines={cart.lines} saving={saving} error={error} onQty={changeQty} onSave={() => save()} />

      {weighing && (
        <WeightSheet product={weighing} initialQty={cart.lines.find((l) => l.productId === weighing.id)?.qty}
          onClose={() => setWeighing(null)}
          onSubmit={(qty) => {
            const product = weighing;
            setWeighing(null);
            guardStock(product, qty, () => changeCart((lines) => (lines.some((l) => l.productId === product.id) ? setQty(lines, product.id, qty) : addQty(lines, product, qty))));
          }} />
      )}
      {sheet === 'cart' && !desktop && <CartSheet lines={cart.lines} saving={saving} error={error} onQty={changeQty} onSave={() => save()} onClose={() => setSheet(null)} />}
      {sheet === 'stock' && (
        <StockWarningSheet lines={cart.lines} shortages={shortages} saving={saving} onQty={changeQty}
          onContinue={() => save({ allowStockCorrection: true })} onSave={() => save()} onBack={() => setSheet('cart')} />
      )}
      {sheet === 'empty' && <EmptyCartSheet onClose={() => setSheet(null)} />}
      {overStock && (
        <OverStockSheet {...overStock} onClose={() => setOverStock(null)}
          onConfirm={() => { confirmedOver.current.add(overStock.product.id); overStock.apply(); setOverStock(null); }} />
      )}
    </>
  );
}

/** Recorded stock is not enough. Selling stays possible (saved as a correction), but never silently. */
function OverStockSheet({ product, qty, onConfirm, onClose }) {
  const stock = `${num(product.stock)} ${product.unit}`;
  return (
    <Sheet label="Stok tercatat kurang" onClose={onClose}>
      <h2 className="text-[17px] font-semibold">{product.stock <= 0 ? `Stok ${product.name} habis` : `Stok ${product.name} tinggal ${stock}`}</h2>
      <p className="mt-1 mb-3 text-[13px] text-ink-2">
        Tercatat {stock}, mau dijual {num(qty)} {product.unit}. Kalau barangnya memang ada di rak, tetap jual: selisihnya dicatat sebagai koreksi saat menyimpan.
        Setelah itu catat lewat Stok masuk supaya angkanya benar lagi.
      </p>
      <div className="space-y-2">
        <Button variant="outline" onClick={onClose}>Batal, jangan dijual</Button>
        <Button onClick={onConfirm}>Barangnya ada, tetap jual</Button>
      </div>
    </Sheet>
  );
}
