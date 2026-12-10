import { Linking } from 'react-native';

import type { Person } from '../types';

/** 人物紹介から開く、人物を調べるページ */
export type PersonLink = { label: string; url: string };

/**
 * wiki_title があれば日本語版 Wikipedia のページ（半角スペースは _ にする）、
 * null の人は「名前 肩書き」の Google 検索。
 */
export function personLink(person: Pick<Person, 'name' | 'title' | 'wiki_title'>): PersonLink {
  if (person.wiki_title) {
    return {
      label: 'Wikipediaで調べる',
      url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(person.wiki_title.replace(/ /g, '_'))}`,
    };
  }
  return {
    label: 'Googleで調べる',
    url: `https://www.google.com/search?q=${encodeURIComponent(`${person.name} ${person.title}`)}`,
  };
}

/** ブラウザで開く（youtube.ts と同じく Linking.openURL） */
export async function openPersonLink(person: Pick<Person, 'name' | 'title' | 'wiki_title'>): Promise<void> {
  try {
    await Linking.openURL(personLink(person).url);
  } catch (e) {
    // ブラウザが一つもない等で開けない場合。今回は表示せずログのみ
    console.warn('人物のページを開けませんでした', e);
  }
}
