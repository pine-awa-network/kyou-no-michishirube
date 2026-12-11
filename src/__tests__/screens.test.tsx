import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Linking, StyleSheet } from 'react-native';

import FavoritesScreen from '../app/(tabs)/favorites';
import ListScreen from '../app/(tabs)/list';
import MoodScreen from '../app/(tabs)/mood';
import ArchiveMonthScreen from '../app/archive/[month]';
import EpisodeScreen from '../app/episode/[episode]';
import MoodTagScreen from '../app/tag/[tag]';
import SettingsScreen from '../app/settings';
import * as Notifications from 'expo-notifications';
import { __resetNotificationStateForTest, syncDailyNotifications } from '../lib/notifications';
import { __resetSettingsMemoryForTest, SETTINGS_STORAGE_KEY } from '../lib/settings';
import { __resetDevOverridesForTest } from '../lib/devDate';
import { allQuotes, findPerson } from '../lib/content';
import { QuoteDetail } from '../components/quote/QuoteDetail';
import { Section } from '../components/quote/Section';
import { colors, fonts } from '../theme';
import {
  __resetFavoritesMemoryForTest,
  FAVORITES_STORAGE_KEY,
  loadFavorites,
} from '../lib/favorites';

const mockStackScreen = jest.fn((_props: unknown) => null);
const stackScreen = mockStackScreen;
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  Stack: { Screen: (props: unknown) => mockStackScreen(props) },
}));
// 実行時は app.json の内容が入る。テストでは app.json の version を渡す
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: require('../../app.json').expo.version } },
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const push = jest.mocked(router.push);
const params = jest.mocked(useLocalSearchParams);

function setJstNoon(ymd: string) {
  jest.setSystemTime(new Date(`${ymd}T03:00:00Z`));
}

/** 端末に保存済みのお気に入りを用意する（新しい順） */
async function seedFavorites(items: { id: number; savedAt: number }[]) {
  await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ version: 1, items }));
  __resetFavoritesMemoryForTest();
  await loadFavorites();
}

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  __resetFavoritesMemoryForTest();
  __resetDevOverridesForTest();
  __resetSettingsMemoryForTest();
  __resetNotificationStateForTest();
  push.mockClear();
  params.mockReturnValue({});
});

afterEach(() => {
  jest.useRealTimers();
});

describe('お気に入り画面', () => {
  it('0件のときは案内と注記を出す', async () => {
    setJstNoon('2027-01-05');
    await render(<FavoritesScreen />);
    await act(async () => {});

    expect(screen.getByText('お気に入り')).toBeTruthy();
    expect(screen.getByText('0件')).toBeTruthy();
    expect(screen.getByText('気に入った言葉を保存すると、ここに並びます')).toBeTruthy();
    expect(
      screen.getByText('お気に入りはこの端末に保存されます。機種変更すると引き継がれません。'),
    ).toBeTruthy();
  });

  it('新しく登録した順に「人物名　◯年 第◯回」で並び、押すと詳細、アイコンで解除', async () => {
    setJstNoon('2027-01-12');
    await seedFavorites([
      { id: 10, savedAt: 3000 },
      { id: 1, savedAt: 1000 },
    ]);
    await render(<FavoritesScreen />);

    expect(screen.getByText('2件')).toBeTruthy();
    const texts = screen.getAllByText(/謂う|云えり/).map((n) => n.props.children);
    expect(texts).toEqual([
      '天は人の上に人を造らず人の下に人を造らずと云えり',
      '過ちて改めざる、是を過ちと謂う',
    ]);
    expect(screen.getByText('福沢諭吉　2027年 第10回')).toBeTruthy();

    await fireEvent.press(screen.getByText('過ちて改めざる、是を過ちと謂う'));
    expect(push).toHaveBeenCalledWith({ pathname: '/episode/[episode]', params: { episode: '1' } });

    await fireEvent.press(screen.getAllByLabelText('保存を解除')[0]!);
    expect(screen.getByText('1件')).toBeTruthy();
    expect(screen.queryByText('福沢諭吉　2027年 第10回')).toBeNull();
  });

  it('配信済みでない回は表示しない', async () => {
    setJstNoon('2027-01-01'); // 第1回だけが配信済み
    await seedFavorites([
      { id: 2, savedAt: 2000 },
      { id: 1, savedAt: 1000 },
    ]);
    await render(<FavoritesScreen />);
    expect(screen.getByText('1件')).toBeTruthy();
    expect(screen.queryByText('論語と算盤は、甚だ遠くして甚だ近いもの')).toBeNull();
  });
});

describe('一覧画面', () => {
  it('今月の回を新しい順に出し、今日の回は「◯年 第◯回・今日」', async () => {
    setJstNoon('2027-01-03');
    await render(<ListScreen />);

    expect(screen.getByText('これまでの言葉')).toBeTruthy();
    expect(screen.getByText('今月（2027年1月）')).toBeTruthy();
    expect(screen.getByText('2027年 第3回・今日')).toBeTruthy();
    expect(screen.getByText('2027年 第2回')).toBeTruthy();
    expect(screen.getByText('2027年 第1回')).toBeTruthy();
    // 未来の回（1/4 以降）は出ない
    expect(screen.queryByText('1月4日（月）')).toBeNull();
    expect(screen.getByText('過去の月はまだありません。')).toBeTruthy();

    await fireEvent.press(screen.getByText('2027年 第2回'));
    expect(push).toHaveBeenCalledWith({
      pathname: '/episode/[episode]',
      params: { episode: '2', date: '2027-01-02' },
    });
  });

  it('過去の月は年の見出しごとにまとめる。はじめは新しい年だけ開き、見出しを押すと開閉する', async () => {
    setJstNoon('2028-03-10');
    await render(<ListScreen />);

    expect(screen.getByText('今月（2028年3月）')).toBeTruthy();
    expect(screen.getByRole('button', { name: '2028年', expanded: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: '2027年', expanded: false })).toBeTruthy();
    expect(screen.getByLabelText('2028年2月、29件')).toBeTruthy();
    expect(screen.getByLabelText('2028年1月、31件')).toBeTruthy();
    expect(screen.queryByLabelText(/^2028年3月、/)).toBeNull(); // 今月は上に出ている
    expect(screen.queryByLabelText(/^2027年\d+月、/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: '2027年' }));
    expect(screen.getAllByLabelText(/^2027年\d+月、/)).toHaveLength(12);
    expect(screen.getByLabelText('2027年12月、31件')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('2027年11月、30件'));
    expect(push).toHaveBeenCalledWith({ pathname: '/archive/[month]', params: { month: '2027-11' } });

    await fireEvent.press(screen.getByRole('button', { name: '2028年' }));
    expect(screen.queryByLabelText('2028年2月、29件')).toBeNull();
  });

  it('配信が1年分の間は、年の見出しは1つだけ', async () => {
    setJstNoon('2027-12-31');
    await render(<ListScreen />);
    expect(screen.getAllByLabelText(/^\d{4}年$/)).toHaveLength(1);
    expect(screen.getByRole('button', { name: '2027年', expanded: true })).toBeTruthy();
    expect(screen.getAllByLabelText(/^2027年\d+月、/)).toHaveLength(11);
  });

  it('年が明けた直後（2028/1/1）は、去年の12か月がすべて選べる', async () => {
    setJstNoon('2028-01-01');
    await render(<ListScreen />);
    expect(screen.getByText('2028年 第1回・今日')).toBeTruthy();
    expect(screen.getByText('過ちて改めざる、是を過ちと謂う')).toBeTruthy();
    expect(screen.getAllByLabelText(/^2027年\d+月、/)).toHaveLength(12);

    await fireEvent.press(screen.getByText('2028年 第1回・今日'));
    expect(push).toHaveBeenCalledWith({
      pathname: '/episode/[episode]',
      params: { episode: '1', date: '2028-01-01' },
    });
  });

  it('検索中は月別表示の代わりに検索結果（全期間・重複なし）', async () => {
    // 2028/1/7 は372日目 → 365本すべて配信済みで、2027年の第1〜7回の言葉は2回目
    setJstNoon('2028-01-07');
    await render(<ListScreen />);

    // 「五輪書」は第3回（宮本武蔵）と第96回（柳生宗矩）。第3回は2回配信されているが1件だけ
    await fireEvent.changeText(screen.getByLabelText('人物名・キーワードで探す（全期間）'), '五輪書');
    expect(screen.getByText('検索結果　2件')).toBeTruthy();
    expect(screen.queryByText('今月（2028年1月）')).toBeNull();
    // 両方の年から見つかる。2回配信された言葉は新しい方の年で出る
    expect(screen.getByText('2028年 第3回')).toBeTruthy();
    expect(screen.getByText('2027年 第96回')).toBeTruthy();
    expect(screen.getAllByText('千日の稽古を鍛とし、万日の稽古を錬とす')).toHaveLength(1);
    expect(screen.getByText('平常心をもって一切の事をなす人、これを名人と言うなり')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('人物名・キーワードで探す（全期間）'), 'ありえない語');
    expect(screen.getByText('見つかりませんでした。')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('検索語を消す'));
    expect(screen.getByText('今月（2028年1月）')).toBeTruthy();
  });

  it('カテゴリを選ぶと絞り込まれ、選択中のチップが切り替わる', async () => {
    setJstNoon('2027-01-03');
    await render(<ListScreen />);

    // 1/3 時点の配信済みは 孔子・渋沢栄一（経営者）・宮本武蔵。科学者（第4回 ニュートン）はまだ
    await fireEvent.press(screen.getByText('科学者'));
    expect(screen.getByText('今月の言葉はまだありません。')).toBeTruthy();
    expect(screen.getByRole('button', { name: '科学者', selected: true })).toBeTruthy();

    await fireEvent.press(screen.getByText('経営者'));
    expect(screen.getByText('2027年 第2回')).toBeTruthy();
    expect(screen.queryByText('2027年 第3回・今日')).toBeNull();

    await fireEvent.press(screen.getByText('偉人・思想家'));
    expect(screen.getByText('2027年 第3回・今日')).toBeTruthy();
  });
});

describe('詳細画面', () => {
  it('配信済みの回を今日の画面と同じ構成で表示する（日付つき）', async () => {
    setJstNoon('2027-01-12');
    params.mockReturnValue({ episode: '10', date: '2027-01-10' });
    await render(<EpisodeScreen />);

    expect(screen.getByText('1月10日（日）')).toBeTruthy();
    expect(screen.getByText('2027年 第10回')).toBeTruthy();
    expect(screen.getByText('天は人の上に人を造らず人の下に人を造らずと云えり')).toBeTruthy();
    expect(
      screen.getByText('人は生まれながらに平等。\n差がつくのは、学ぶかどうかによる。', { normalizer: (s) => s }),
    ).toBeTruthy();
    for (const title of ['言葉の背景', 'たとえば', 'うんちく', '関連することわざ', '人物紹介', 'こんな時に']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(screen.getByText('保存')).toBeTruthy();
  });

  it('未来の回は表示しない', async () => {
    setJstNoon('2027-01-01');
    params.mockReturnValue({ episode: '10' });
    await render(<EpisodeScreen />);
    expect(screen.getByText('この回はまだ配信されていません。')).toBeTruthy();
    expect(screen.queryByText('天は人の上に人を造らず人の下に人を造らずと云えり')).toBeNull();
  });

  it('配信記録にない日付は表示しない（回だけ出す）', async () => {
    setJstNoon('2027-01-05');
    params.mockReturnValue({ episode: '3', date: '2027-01-04' }); // 1/4 は第4回
    await render(<EpisodeScreen />);
    expect(screen.queryByText('1月4日（月）')).toBeNull();
    expect(screen.getByText('2027年 第3回')).toBeTruthy();
  });
});

describe('詳細画面の「◯年 第◯回」', () => {
  it('一覧から開いた時はその配信日の年、日付なし（お気に入りから）の時は最初の配信日の年', async () => {
    setJstNoon('2028-02-14');
    params.mockReturnValue({ episode: '45', date: '2028-02-14' });
    const first = await render(<EpisodeScreen />);
    expect(screen.getByText('2028年 第45回')).toBeTruthy();
    expect(screen.getByText('2月14日（月）')).toBeTruthy();
    await first.unmount();

    params.mockReturnValue({ episode: '45' });
    await render(<EpisodeScreen />);
    expect(screen.getByText('2027年 第45回')).toBeTruthy();
  });

  it('ヘッダーのタイトルも同じ形', async () => {
    setJstNoon('2027-02-14');
    params.mockReturnValue({ episode: '45' });
    stackScreen.mockClear();
    await render(<EpisodeScreen />);
    expect(stackScreen).toHaveBeenLastCalledWith({ options: { title: '2027年 第45回' } });
  });
});

describe('過去の月の画面', () => {
  it('その月の回を新しい順に出す', async () => {
    setJstNoon('2028-01-05');
    params.mockReturnValue({ month: '2027-12' });
    await render(<ArchiveMonthScreen />);

    expect(screen.getByText('31件')).toBeTruthy();
    const cards = screen.getAllByRole('button');
    // FlatList なので最初の数件だけ描画される。先頭が月末・2件目がその前日（新しい順）
    expect(within(cards[0]!).getByText('12月31日（金）')).toBeTruthy();
    expect(within(cards[1]!).getByText('12月30日（木）')).toBeTruthy();
  });
});

describe('気分から探す', () => {
  it('見出し・説明・2グループのタグ・注記を出し、押すとタグ別一覧を開く', async () => {
    await render(<MoodScreen />);
    expect(screen.getByText('いまの気分から探す')).toBeTruthy();
    expect(
      screen.getByText('今の自分に近いものを選ぶと、これまでに届いた言葉から合うものを表示します。'),
    ).toBeTruthy();
    expect(screen.getByText('仕事・人生で迷った時')).toBeTruthy();
    expect(screen.getByText('心が疲れた時')).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(12);
    expect(screen.getByText('※ 試験導入中の機能です')).toBeTruthy();

    await fireEvent.press(screen.getByText('疲れた時'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tag/[tag]', params: { tag: '疲れた時' } });
  });

  it('タグ別一覧: 配信済みの言葉だけを1件ずつ', async () => {
    setJstNoon('2028-01-07'); // 372日目 → 365本すべてが配信済み（第1〜7回の言葉は2回。武蔵の回も2回）
    params.mockReturnValue({ tag: '疲れた時' });
    await render(<MoodTagScreen />);
    // 「疲れた時」は 第3・22・29・37・44・49・52・55・56・68・70・75・80・83・86・98・117・125・136・140・142・146・186・204・208・210・218・221・223・226・238・244・245・253・277・278・282・283・287・289・291・293・305・307・309・313・317・319・327・328・333・334・340・354回
    expect(screen.getByText('54件')).toBeTruthy();
    expect(screen.getAllByText('千日の稽古を鍛とし、万日の稽古を錬とす')).toHaveLength(1);
  });

  it('タグ別一覧: 未配信の言葉は出さない', async () => {
    setJstNoon('2027-01-01'); // 第1回（孔子）だけ配信済み
    params.mockReturnValue({ tag: '疲れた時' });
    await render(<MoodTagScreen />);
    expect(screen.getByText('まだこの気分の言葉は届いていません')).toBeTruthy();
  });

  it('詳細画面の「こんな時に」のチップからもタグ別一覧を開く', async () => {
    setJstNoon('2027-01-05');
    params.mockReturnValue({ episode: '1' });
    await render(<EpisodeScreen />);
    await fireEvent.press(screen.getByText('人間関係に悩む時'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tag/[tag]', params: { tag: '人間関係に悩む時' } });
  });
});
describe('言葉の詳細の見た目', () => {
  it('区画の見出しは明朝の太字・琥珀（fontWeight は指定しない）', async () => {
    await render(<Section title="うんちく">{null}</Section>);
    const style = StyleSheet.flatten(screen.getByText('うんちく').props.style);
    expect(style).toMatchObject({ fontFamily: fonts.serifBold, color: colors.accent });
    expect(style.fontWeight).toBeUndefined();
  });

  it('言葉の詳細の「こんな時に」のタグは文字が紺・枠が琥珀（背景と大きさは従来どおり）', async () => {
    const quote = allQuotes[0]!;
    const tag = quote.mood_tags[0]!;
    await render(
      <QuoteDetail quote={quote} person={findPerson(quote.person_id)} deliveredIds={new Set([quote.id])} />,
    );
    expect(StyleSheet.flatten(screen.getByText(tag).props.style)).toMatchObject({
      color: colors.text,
      fontSize: 13,
    });
    expect(StyleSheet.flatten(screen.getByRole('button', { name: tag }).props.style)).toMatchObject({
      borderColor: colors.accent,
      backgroundColor: colors.quoteCard,
      minHeight: 40,
    });
  });
});

describe('設定画面', () => {
  it('本文に「設定」の見出しを出さない・3つの項目とバージョン', async () => {
    await render(<SettingsScreen />);
    await act(async () => {});
    expect(screen.queryByText('設定')).toBeNull(); // 見出しはヘッダーだけ
    expect(screen.getAllByText('毎朝のお知らせ').length).toBeGreaterThan(0);
    expect(screen.getByText('7:00')).toBeTruthy();
    for (const label of ['言葉の出典について', '利用規約', 'プライバシーポリシー', 'お問い合わせ', 'バージョン']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText('1.0.0')).toBeTruthy();
  });

  it('文字の大きさを選ぶと選択中になり保存される', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByText('大'));
    expect(screen.getByRole('button', { name: '大', selected: true })).toBeTruthy();
    const raw = JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY))!);
    expect(raw.textScale).toBe('large');
  });

  it('通知が許可されていないときは案内を出す', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    } as never);
    await render(<SettingsScreen />);
    await act(async () => {
      await syncDailyNotifications({ enabled: true, hour: 7, minute: 0 });
    });
    expect(screen.getByText(/通知が許可されていないため/)).toBeTruthy();
    jest.mocked(Notifications.getPermissionsAsync).mockReset();
  });

  it('お問い合わせはメールアプリ（mailto）を開く', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByText('お問い合わせ'));
    expect(openURL).toHaveBeenCalledWith('mailto:pa.net.moonshot@gmail.com');
    expect(alert).not.toHaveBeenCalled();
    openURL.mockRestore();
    alert.mockRestore();
  });

  it('メールアプリを開けないときはメールアドレスを表示する', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByText('お問い合わせ'));
    await act(async () => {});
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0]?.[1]).toContain('pa.net.moonshot@gmail.com');
    openURL.mockRestore();
    alert.mockRestore();
  });

  it('利用規約は公開ページを開く', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByText('利用規約'));
    expect(openURL).toHaveBeenCalledWith('https://pine-awa-network.github.io/kyou-no-michishirube/terms/');
    openURL.mockRestore();
  });

  it('プライバシーポリシーは公開ページを開く', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByText('プライバシーポリシー'));
    expect(openURL).toHaveBeenCalledWith('https://pine-awa-network.github.io/kyou-no-michishirube/privacy/');
    openURL.mockRestore();
  });
});