import type {BouquetProduct} from './catalog';

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase()
    .replace(/['’‘ʻʼ`´]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function matchesSearch(product: BouquetProduct, query: string) {
  const words = normalize(query).split(/\s+/);
  const text = normalize([product.name, product.category, product.subtitle, product.description,
    ...product.palette.map(color => color.name),
    ...product.sizes.map(size => size.label + ' ' + size.stemCount)].join(' '));
  return words.every(word => text.includes(word));
}
