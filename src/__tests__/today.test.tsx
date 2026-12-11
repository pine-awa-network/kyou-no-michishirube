import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';

import TodayScreen from '../app/(tabs)/index';
import { ToastHost } from '../components/ToastHost';
import { __resetDevOverridesForTest } from '../lib/devDate';
import { __resetFavoritesMemoryForTest, FAVORITES_STORAGE_KEY } from '../lib/favorites';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

/** 日本時間で指定日の正午にする */
function setJstNoon(ymd: string) {
  jest.setSystemTime(new Date(`${ymd}T03:00:00Z`));
}

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  __resetFavoritesMemoryForTest();
  // 前のテストの画面は片付け済みなので act で包まなくてよい
  __resetDevOverridesForTest();
  jest.mocked(Clipboard.setStringAsync).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('今日の画面', () => {
  it('第1回（1/1）: 言葉・人物・各区画・おすすめ動画が表示される', async () => {
    setJstNoon('2027-01-01');
    await render(<TodayScreen />);

    expect(screen.getByText('今日の道しるべ')).toBeTruthy();
    expect(screen.getByText('がんばる毎日に、そっとひと言のエールを')).toBeTruthy();
    expect(screen.getByText('2027年 第1回')).toBeTruthy();
    expect(screen.getByText('過ちて改めざる、是を過ちと謂う')).toBeTruthy();
    expect(screen.getAllByText('孔子').length).toBeGreaterThan(0);
    expect(screen.getByText('思想家／『論語』衛霊公篇')).toBeTruthy();
    expect(screen.getByText('出典確認済み')).toBeTruthy();
    expect(
      screen.getByText('失敗は誰にでもある。\n本当にいけないのは、失敗に気づいても直さないこと。', {
        normalizer: (s) => s,
      }),
    ).toBeTruthy();
    expect(screen.getByText(/^仕事で書類の数字を間違えて提出してしまった。/)).toBeTruthy();
    for (const title of ['言葉の背景', 'たとえば', 'うんちく', '関連することわざ', '人物紹介', 'こんな時に']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(screen.getByText('おすすめの関連動画')).toBeTruthy();
    expect(screen.getByText('YouTubeで他の動画も探す（孔子 論語）')).toBeTruthy();
    expect(screen.getByText('失敗した時')).toBeTruthy();
  });

  it('第2回（1/2）: video_url がないので検索ボタンと注記', async () => {
    setJstNoon('2027-01-02');
    await render(<TodayScreen />);

    expect(screen.getByText('2027年 第2回')).toBeTruthy();
    expect(screen.getByText('論語と算盤は、甚だ遠くして甚だ近いもの')).toBeTruthy();
    expect(screen.getByText('関連動画')).toBeTruthy();
    expect(screen.getByText('YouTubeで関連動画を探す')).toBeTruthy();
    expect(screen.getByText('検索ワード：渋沢栄一 論語と算盤')).toBeTruthy();
    expect(
      screen.getByText('YouTubeが開きます。動画の内容はアプリが確認したものではありません。'),
    ).toBeTruthy();
  });

  it('第3回（1/3）', async () => {
    setJstNoon('2027-01-03');
    await render(<TodayScreen />);
    expect(screen.getByText('1月3日（日）')).toBeTruthy();
    expect(screen.getByText('2027年 第3回')).toBeTruthy();
    expect(screen.getByText('千日の稽古を鍛とし、万日の稽古を錬とす')).toBeTruthy();
    expect(screen.getAllByText('宮本武蔵').length).toBeGreaterThan(0);
  });

  it('31日目（1/31）は第31回', async () => {
    setJstNoon('2027-01-31');
    await render(<TodayScreen />);
    expect(screen.getByText('1月31日（日）')).toBeTruthy();
    expect(screen.getByText('2027年 第31回')).toBeTruthy();
    // 言葉カードは data の改行位置で表示する
    expect(screen.getByText('天の時は地の利に如かず、\n地の利は人の和に如かず')).toBeTruthy();
  });

  it('90日目（3/31）は第90回', async () => {
    setJstNoon('2027-03-31');
    await render(<TodayScreen />);
    expect(screen.getByText('3月31日（水）')).toBeTruthy();
    expect(screen.getByText('2027年 第90回')).toBeTruthy();
  });

  it('91日目（4/1）は第91回', async () => {
    setJstNoon('2027-04-01');
    await render(<TodayScreen />);
    expect(screen.getByText('4月1日（木）')).toBeTruthy();
    expect(screen.getByText('2027年 第91回')).toBeTruthy();
    expect(screen.getByText('知行合一')).toBeTruthy();
  });

  it('120日目（4/30）は第120回', async () => {
    setJstNoon('2027-04-30');
    await render(<TodayScreen />);
    expect(screen.getByText('4月30日（金）')).toBeTruthy();
    expect(screen.getByText('2027年 第120回')).toBeTruthy();
  });

  it('121日目（5/1）は第121回', async () => {
    setJstNoon('2027-05-01');
    await render(<TodayScreen />);
    expect(screen.getByText('5月1日（土）')).toBeTruthy();
    expect(screen.getByText('2027年 第121回')).toBeTruthy();
    expect(screen.getByText('何事も、\n始めが最も肝心である')).toBeTruthy();
  });

  it('150日目（5/30）は第150回', async () => {
    setJstNoon('2027-05-30');
    await render(<TodayScreen />);
    expect(screen.getByText('5月30日（日）')).toBeTruthy();
    expect(screen.getByText('2027年 第150回')).toBeTruthy();
  });

  it('151日目（5/31）は第151回', async () => {
    setJstNoon('2027-05-31');
    await render(<TodayScreen />);
    expect(screen.getByText('5月31日（月）')).toBeTruthy();
    expect(screen.getByText('2027年 第151回')).toBeTruthy();
    expect(screen.getByText('青は藍より出でて、\n藍より青し')).toBeTruthy();
  });

  it('180日目（6/29）は第180回', async () => {
    setJstNoon('2027-06-29');
    await render(<TodayScreen />);
    expect(screen.getByText('6月29日（火）')).toBeTruthy();
    expect(screen.getByText('2027年 第180回')).toBeTruthy();
  });

  it('181日目（6/30）は第181回', async () => {
    setJstNoon('2027-06-30');
    await render(<TodayScreen />);
    expect(screen.getByText('6月30日（水）')).toBeTruthy();
    expect(screen.getByText('2027年 第181回')).toBeTruthy();
    expect(screen.getByText('吾日に三たび\n吾が身を省みる')).toBeTruthy();
  });

  it('210日目（7/29）は第210回', async () => {
    setJstNoon('2027-07-29');
    await render(<TodayScreen />);
    expect(screen.getByText('7月29日（木）')).toBeTruthy();
    expect(screen.getByText('2027年 第210回')).toBeTruthy();
  });

  it('211日目（7/30）は第211回', async () => {
    setJstNoon('2027-07-30');
    await render(<TodayScreen />);
    expect(screen.getByText('7月30日（金）')).toBeTruthy();
    expect(screen.getByText('2027年 第211回')).toBeTruthy();
    expect(screen.getByText('夢に向かって\n自信を持って進めば、\n思いがけない成功に出会う')).toBeTruthy();
  });

  it('240日目（8/28）は第240回', async () => {
    setJstNoon('2027-08-28');
    await render(<TodayScreen />);
    expect(screen.getByText('8月28日（土）')).toBeTruthy();
    expect(screen.getByText('2027年 第240回')).toBeTruthy();
  });

  it('241日目（8/29）は第241回', async () => {
    setJstNoon('2027-08-29');
    await render(<TodayScreen />);
    expect(screen.getByText('8月29日（日）')).toBeTruthy();
    expect(screen.getByText('2027年 第241回')).toBeTruthy();
    expect(screen.getByText('大切なものは、\n目に見えない')).toBeTruthy();
  });

  it('270日目（9/27）は第270回', async () => {
    setJstNoon('2027-09-27');
    await render(<TodayScreen />);
    expect(screen.getByText('9月27日（月）')).toBeTruthy();
    expect(screen.getByText('2027年 第270回')).toBeTruthy();
  });

  it('271日目（9/28）は第271回', async () => {
    setJstNoon('2027-09-28');
    await render(<TodayScreen />);
    expect(screen.getByText('9月28日（火）')).toBeTruthy();
    expect(screen.getByText('2027年 第271回')).toBeTruthy();
    expect(screen.getByText('今は、\n問いそのものを生きなさい')).toBeTruthy();
  });

  it('300日目（10/27）は第300回', async () => {
    setJstNoon('2027-10-27');
    await render(<TodayScreen />);
    expect(screen.getByText('10月27日（水）')).toBeTruthy();
    expect(screen.getByText('2027年 第300回')).toBeTruthy();
  });

  it('301日目（10/28）は第301回', async () => {
    setJstNoon('2027-10-28');
    await render(<TodayScreen />);
    expect(screen.getByText('10月28日（木）')).toBeTruthy();
    expect(screen.getByText('2027年 第301回')).toBeTruthy();
    expect(screen.getByText('時に及んで\n当に勉励すべし、\n歳月は人を待たず')).toBeTruthy();
  });

  it('330日目（11/26）は第330回', async () => {
    setJstNoon('2027-11-26');
    await render(<TodayScreen />);
    expect(screen.getByText('11月26日（金）')).toBeTruthy();
    expect(screen.getByText('2027年 第330回')).toBeTruthy();
  });

  it('331日目（11/27）は第331回', async () => {
    setJstNoon('2027-11-27');
    await render(<TodayScreen />);
    expect(screen.getByText('11月27日（土）')).toBeTruthy();
    expect(screen.getByText('2027年 第331回')).toBeTruthy();
    expect(screen.getByText('目先の利益のために、\n未来を売り渡す\nことはしない')).toBeTruthy();
  });

  it('365日目（12/31）は第365回', async () => {
    setJstNoon('2027-12-31');
    await render(<TodayScreen />);
    expect(screen.getByText('12月31日（金）')).toBeTruthy();
    expect(screen.getByText('2027年 第365回')).toBeTruthy();
    expect(screen.getByText('去年今年\n貫く棒の\n如きもの')).toBeTruthy();
  });

  it('開発用バーで翌日に切り替えると次の回が表示される', async () => {
    setJstNoon('2027-01-01');
    await render(<TodayScreen />);
    expect(screen.getByText('2027年 第1回')).toBeTruthy();

    await fireEvent.press(screen.getByText('翌日 ▶'));
    expect(screen.getByText('2027年 第2回')).toBeTruthy();

    await fireEvent.press(screen.getByText('今日'));
    expect(screen.getByText('2027年 第1回')).toBeTruthy();
  });
});

describe('保存とコピー', () => {
  it('保存を押すと「保存済み」になり、もう一度押すと戻る。端末に保存される', async () => {
    setJstNoon('2027-01-02');
    await render(<TodayScreen />);

    await fireEvent.press(screen.getByText('保存'));
    expect(screen.getByText('保存済み')).toBeTruthy();
    const saved = JSON.parse((await AsyncStorage.getItem(FAVORITES_STORAGE_KEY))!);
    expect(saved.items.map((f: { id: number }) => f.id)).toEqual([2]);

    await fireEvent.press(screen.getByText('保存済み'));
    expect(screen.getByText('保存')).toBeTruthy();
  });

  it('コピーを押すと「言葉 ── 人物名」をコピーし「コピーしました」と出る', async () => {
    setJstNoon('2027-01-01');
    await render(
      <>
        <TodayScreen />
        <ToastHost />
      </>,
    );

    await fireEvent.press(screen.getByText('コピー'));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('過ちて改めざる、是を過ちと謂う ── 孔子');
    expect(screen.getByText('コピーしました')).toBeTruthy();

    // 少し経つと消える
    await act(async () => {
      jest.advanceTimersByTime(2500);
    });
    expect(screen.queryByText('コピーしました')).toBeNull();
  });
});
