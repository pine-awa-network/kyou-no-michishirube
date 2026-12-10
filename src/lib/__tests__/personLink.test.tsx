import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import personsJson from '../../../assets/data/persons.json';
import { PersonSection } from '../../components/quote/PersonSection';
import type { Person } from '../../types';
import { allPersons, findPerson, parsePersons } from '../content';
import { openPersonLink, personLink } from '../personLink';

const person = (wiki_title: string | null, name = '宮本武蔵', title = '剣術家'): Person => ({
  id: 1,
  name,
  years: '',
  title,
  profile: '紹介文',
  category: '偉人・思想家',
  wiki_title,
});

describe('人物を調べるリンクの URL', () => {
  it('wiki_title がある人は日本語版 Wikipedia のページ', () => {
    expect(personLink(person('宮本武蔵'))).toEqual({
      label: 'Wikipediaで調べる',
      url: 'https://ja.wikipedia.org/wiki/%E5%AE%AE%E6%9C%AC%E6%AD%A6%E8%94%B5',
    });
  });

  it('ページ名の半角スペースは _ にしてから符号化する', () => {
    expect(personLink(person('伊藤忠兵衛 (初代)')).url).toBe(
      `https://ja.wikipedia.org/wiki/${encodeURIComponent('伊藤忠兵衛_(初代)')}`,
    );
    expect(personLink(person('伊藤忠兵衛 (初代)')).url).not.toMatch(/%20| /);
  });

  it('wiki_title が null の人は「名前 肩書き」の Google 検索', () => {
    expect(personLink(person(null, 'ミルトン・ハーシー', '実業家'))).toEqual({
      label: 'Googleで調べる',
      url: `https://www.google.com/search?q=${encodeURIComponent('ミルトン・ハーシー 実業家')}`,
    });
  });

  it('実データ：橋本左内は Wikipedia、ミルトン・ハーシー（id 110）は Google', () => {
    expect(personLink(findPerson(327)!).url).toBe(
      `https://ja.wikipedia.org/wiki/${encodeURIComponent(findPerson(327)!.wiki_title!)}`,
    );
    const hershey = findPerson(110)!;
    expect(hershey.wiki_title).toBeNull();
    expect(personLink(hershey).url).toBe(
      `https://www.google.com/search?q=${encodeURIComponent(`${hershey.name} ${hershey.title}`)}`,
    );
  });
});

describe('persons.json の wiki_title', () => {
  it('全員に wiki_title キーがあり、値は空でない文字列か null', () => {
    for (const p of personsJson as Record<string, unknown>[]) {
      expect(p).toHaveProperty('wiki_title');
      const v = p.wiki_title;
      expect(v === null || (typeof v === 'string' && v !== '')).toBe(true);
    }
    expect(allPersons.filter((p) => p.wiki_title === null)).toHaveLength(17);
  });

  it('読み込みチェックで wiki_title がない・不正な値は例外にする', () => {
    const base = personsJson[0] as Record<string, unknown>;
    const { wiki_title: _omit, ...missing } = base;
    for (const bad of [missing, { ...base, wiki_title: '' }, { ...base, wiki_title: 1 }]) {
      expect(() => parsePersons([bad])).toThrow('wiki_title');
    }
  });

  it('橋本左内（id 327）の紹介文は「25歳で世を去った」', () => {
    const p = findPerson(327)!;
    expect(p.name).toBe('橋本左内');
    expect(p.profile).toContain('25歳で世を去った');
    expect(p.profile).not.toContain('26歳');
  });
});

describe('人物紹介のリンク', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  beforeEach(() => jest.clearAllMocks());

  it('Wikipedia のある人：「Wikipediaで調べる」を押すとページを開く', async () => {
    await render(<PersonSection person={person('宮本武蔵')} />);
    await fireEvent.press(screen.getByText('Wikipediaで調べる'));
    expect(openURL).toHaveBeenCalledWith(personLink(person('宮本武蔵')).url);
    expect(screen.queryByText('Googleで調べる')).toBeNull();
  });

  it('null の人：「Googleで調べる」を押すと検索を開く', async () => {
    await render(<PersonSection person={person(null)} />);
    await fireEvent.press(screen.getByText('Googleで調べる'));
    expect(openURL).toHaveBeenCalledWith(personLink(person(null)).url);
    expect(screen.queryByText('Wikipediaで調べる')).toBeNull();
  });

  it('開けない時もエラーにしない', async () => {
    openURL.mockRejectedValueOnce(new Error('no browser'));
    const warn = jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
    await expect(openPersonLink(person(null))).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });
});
