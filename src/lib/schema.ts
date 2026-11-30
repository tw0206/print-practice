import { SITE } from '../data/site';
import { abs } from './url';

export const personLd = () => ({
  '@type': 'Person',
  '@id': abs('about/#author'),
  name: SITE.author.name,
  url: abs('about/'),
  description: SITE.author.bio,
  jobTitle: '印刷媒合產業業內人士',
  knowsAbout: ['印刷', '印前作業', '紙張', '印刷加工', '印刷發包'],
});

export const websiteLd = () => ({
  '@type': 'WebSite',
  '@id': abs('#website'),
  name: SITE.name,
  alternateName: SITE.en,
  url: abs(),
  description: SITE.description,
  inLanguage: 'zh-Hant-TW',
  author: { '@id': abs('about/#author') },
});

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
});
