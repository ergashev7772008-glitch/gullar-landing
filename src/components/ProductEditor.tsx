import {ImageFile} from './ImageFile';
import {useState} from 'react';
import type {BouquetProduct} from '../data/catalog';

function editable(p: BouquetProduct) {
  return {...p, sizes: p.sizes.filter(s => !(p.id.startsWith('prod-') && s.id === 'luxe' && s.label === 'Lyuks' && s.stemCount === '25 dona' && s.price === Math.round(p.sizes[0].price * 1.45)))};
}
export function ProductEditor({products, auth, onSaved}: {products: BouquetProduct[]; auth: string; onSaved: (product: BouquetProduct) => void}) {
  const [original, setOriginal] = useState<BouquetProduct | undefined>(products[0]);
  const [draft, setDraft] = useState<BouquetProduct | undefined>(products[0] && editable(products[0]));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function select(product: BouquetProduct | undefined) {
    setOriginal(product);
    setDraft(product && editable(product));
  }
  async function request(url: string, header: string, method = 'GET', body?: unknown) {
    const response = await fetch(url, {method, headers: {Authorization: header, 'Content-Type': 'application/json'},
      body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store'});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Saqlashda xato.');
    return result;
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Ulanishda xato.'); }
    finally { setBusy(false); }
  }
  return <div className="admin-editor my-4">
      {draft && <form onSubmit={e => {e.preventDefault(); void run(async () => {
        const {product} = await request('/api/admin/products/' + encodeURIComponent(draft.id), auth, 'PATCH', {original, product: draft});
        select(product); onSaved(product); setMessage('Saqlandi. Buket katalogda yangilandi.');
      });}}>
        <fieldset disabled={busy} className="grid gap-3">
          <label>Buketni tanlang<select value={draft.id} onChange={e => {select(products.find(p => p.id === e.target.value)); setMessage('');}}>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Nomi<input required value={draft.name} onChange={e => setDraft({...draft, name: e.target.value})}/></label>
          <label>Rasm manzili<input required value={draft.image} onChange={e => setDraft({...draft, image:e.target.value})}/></label>
          <ImageFile onChange={image => setDraft({...draft, image})}/>
          <label>Qisqa tavsif<input value={draft.subtitle} onChange={e => setDraft({...draft, subtitle: e.target.value})}/></label>
          <label>Tavsif<textarea value={draft.description} onChange={e => setDraft({...draft, description: e.target.value})}/></label>
          {draft.sizes.map((s,i) => <label key={s.id}>{s.label} narxi (so‘m)<input required min="1" step="1" type="number" value={s.price || ''} onChange={e => setDraft({...draft, sizes: draft.sizes.map((v,j) => j === i ? {...v, price: Number(e.target.value)} : v)})}/></label>)}
          {draft.palette.map((c,i) => <div className="flex items-end gap-2" key={i}>
            <label>Rang nomi<input required value={c.name} onChange={e => setDraft({...draft, palette: draft.palette.map((v,j) => j === i ? {...v, name: e.target.value} : v)})}/></label>
            <input aria-label={c.name + ' rangini tanlash'} type="color" value={c.hex} onChange={e => setDraft({...draft, palette: draft.palette.map((v,j) => j === i ? {...v, hex: e.target.value} : v)})}/>
          </div>)}
          <button>Saqlash</button>
        </fieldset>
      </form>}
<p role="status">{message}</p></div>;
}
