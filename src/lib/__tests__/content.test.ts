import personsJson from '../../../assets/data/persons.json';
import quotesJson from '../../../assets/data/quotes.json';
import { findUnknownMoodTags } from '../../constants/moodTags';
import { getTodayEntry } from '../delivery';
import { quoteOneLine } from '../quoteText';
import quoteOneLineTexts from './fixtures/quoteOneLineTexts.json';
import {
  allPersons,
  allQuotes,
  deliverableStatuses,
  findPerson,
  getDeliverableQuotes,
  parseQuotes,
} from '../content';

// 指定した回のうち、12文字を超える行がある回の id（詩の行末に残した全角スペースは数えない）
const tooLongLineIds = (from: number, to: number) =>
  allQuotes
    .filter((q) => q.id >= from && q.id <= to)
    .filter((q) => q.text.split('\n').some((line) => [...line.replace(/　+$/, '')].length > 12))
    .map((q) => q.id);

describe('同梱データ', () => {
  it('quotes は id 順で365件、persons は355人（id 1〜355）', () => {
    expect(allQuotes.map((q) => q.id)).toEqual(Array.from({ length: 365 }, (_, i) => i + 1));
    expect(allPersons.map((p) => p.id)).toEqual(Array.from({ length: 355 }, (_, i) => i + 1));
  });

  it('quotes・persons とも id の重複がない', () => {
    // parseQuotes は id を並べ替えて連番を確かめるため、元の JSON の並びでも重複を直接確かめる
    const quoteIds = (quotesJson as { id: number }[]).map((q) => q.id);
    const personIds = (personsJson as { id: number }[]).map((p) => p.id);
    expect(quoteIds).toHaveLength(365);
    expect(new Set(quoteIds).size).toBe(quoteIds.length);
    expect(new Set(personIds).size).toBe(personIds.length);
  });

  it('全365件の person_id がすべて persons に存在する', () => {
    const missing = allQuotes.filter((q) => !findPerson(q.person_id)).map((q) => q.id);
    expect(missing).toEqual([]);
  });

  it('既存の人物を参照する回（第32・60・120回=渋沢栄一、第39回=カーネギー、第50回=フランクリン、第58回=孔子、第138回=豊田佐吉、第156回=嘉納治五郎）', () => {
    const personOf = (id: number) => allQuotes.find((q) => q.id === id)?.person_id;
    expect([32, 39, 50, 58, 60, 120, 138, 156].map(personOf)).toEqual([2, 11, 5, 1, 2, 2, 22, 16]);
  });

  it('第61〜90回はすべて新しい人物（id 55〜84 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 61 && q.id <= 90).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 30 }, (_, i) => i + 55));
  });

  it('第18回の出典は日付入り、第52回の review_note は削除済み', () => {
    const q = (id: number) => allQuotes.find((x) => x.id === id);
    expect(q(18)?.source).toBe('弟テオへの手紙（1884年10月ごろ）');
    expect(q(52)?.review_note).toBeUndefined();
  });

  it('第91〜119回はすべて新しい人物（id 85〜113 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 91 && q.id <= 119).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 29 }, (_, i) => i + 85));
  });

  it('第121〜150回は第138回（豊田佐吉）を除いてすべて新しい人物（id 114〜142 を順に参照）', () => {
    const personIds = allQuotes
      .filter((q) => q.id >= 121 && q.id <= 150 && q.id !== 138)
      .map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 29 }, (_, i) => i + 114));
  });

  it('第151〜180回は第156回（嘉納治五郎）を除いてすべて新しい人物（id 143〜171 を順に参照）', () => {
    const personIds = allQuotes
      .filter((q) => q.id >= 151 && q.id <= 180 && q.id !== 156)
      .map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 29 }, (_, i) => i + 143));
  });

  it('第181〜210回はすべて新しい人物（id 172〜201 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 181 && q.id <= 210).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 30 }, (_, i) => i + 172));
  });

  it('第211〜240回は第216回（金栗四三）を除いてすべて新しい人物（id 202〜230 を順に参照）', () => {
    expect(allQuotes.find((q) => q.id === 216)?.person_id).toBe(52);
    const personIds = allQuotes
      .filter((q) => q.id >= 211 && q.id <= 240 && q.id !== 216)
      .map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 29 }, (_, i) => i + 202));
  });

  it('第241〜270回はすべて新しい人物（id 231〜260 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 241 && q.id <= 270).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 30 }, (_, i) => i + 231));
  });

  it('第271〜300回はすべて新しい人物（id 261〜290 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 271 && q.id <= 300).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 30 }, (_, i) => i + 261));
  });

  it('第301〜330回はすべて新しい人物（id 291〜320 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 301 && q.id <= 330).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 30 }, (_, i) => i + 291));
  });

  it('第331〜365回はすべて新しい人物（id 321〜355 を順に参照）', () => {
    const personIds = allQuotes.filter((q) => q.id >= 331 && q.id <= 365).map((q) => q.person_id);
    expect(personIds).toEqual(Array.from({ length: 35 }, (_, i) => i + 321));
  });

  it('全365件の mood_tags が12個のマスターに含まれる（空でない）', () => {
    expect(findUnknownMoodTags(allQuotes)).toEqual([]);
    expect(allQuotes.filter((q) => q.mood_tags.length === 0).map((q) => q.id)).toEqual([]);
  });

  it('全365件、改行（\\n）を取り除くと改行を入れる前の言葉と一字一句同じ（全角スペースも含めて比べる）', () => {
    // fixtures/quoteOneLineTexts.json は改行を入れる前の言葉。言葉そのものを直す時はこちらも直す
    const expected = quoteOneLineTexts as Record<string, string>;
    expect(Object.keys(expected)).toHaveLength(365);
    const mismatched = allQuotes
      .filter((q) => quoteOneLine(q.text) !== expected[String(q.id)])
      .map((q) => ({ id: q.id, actual: quoteOneLine(q.text), expected: expected[String(q.id)] }));
    expect(mismatched).toEqual([]);
  });

  it('改行の入れ方の確認（第24・77回は全角スペース＋改行、第59・65回は全角スペースなし、第35・46・54・56・62・66・67・74・80回は改行なし）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    expect(text(24)).toBe('為せば成る　\n為さねば成らぬ何事も　\n成らぬは人の為さぬなりけり');
    expect(text(59)).toBe('稽古とは\n一より習い十を知り、\n十よりかえるもとのその一');
    // 第77回は「劫初より」の後だけスペースなしの改行（全角スペースは「殿堂に」の後の1か所のみ）
    expect(text(77)).toBe('劫初より\n作りいとなむ殿堂に　\nわれも黄金の釘一つ打つ');
    expect(text(65)).toBe('おもしろき\nこともなき世を\nおもしろく');
    expect(
      [35, 46, 54, 56, 62, 66, 67, 74, 80].filter((id) => text(id)?.includes('\n')),
    ).toEqual([]);
  });

  it('改行の入れ方の確認（第91〜120回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    // 第93回は俳句として3行（スペースなし）
    expect(text(93)).toBe('やせ蛙\nまけるな一茶\n是に有');
    // 第99回は短歌。元の全角スペース2か所は「全角スペース＋改行」、「えらく」の後はスペースなしの改行
    expect(text(99)).toBe('友がみなわれよりえらく\n見ゆる日よ　\n花を買ひ来て　\n妻としたしむ');
    expect(text(99)?.match(/　\n/g)).toHaveLength(2);
    expect(text(99)?.match(/[^　]\n/g)).toHaveLength(1);
    expect(
      [91, 92, 97, 102, 103, 107, 109, 114, 116, 120].filter((id) => text(id)?.includes('\n')),
    ).toEqual([]);
    // 改行を入れた回は、どの行も12字以内（行末の全角スペースは数えない）
    const over = allQuotes
      .filter((q) => q.id >= 91 && q.text.includes('\n'))
      .filter((q) => q.text.split('\n').some((l) => [...l.replace(/　+$/, '')].length > 12))
      .map((q) => q.id);
    expect(over).toEqual([]);
  });

  it('改行の入れ方の確認（第121〜150回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    // 第122回は第110回と同じく、かっこの前で改行
    expect(text(122)).toBe('THINK\n（考えよ）');
    // 第125回は「以て」を行末に置き、前半と後半の形をそろえる
    expect(text(125)).toBe('淡泊に非ざれば以て\n志を明らかにする無く、\n寧静に非ざれば以て\n遠きを致す無し');
    expect(text(126)).toBe('土俵でわしが倒れるのを\n見たければ、\nわしが風邪を\nひいた時に来い');
    // 第135回は5行
    expect(text(135)?.split('\n')).toHaveLength(5);
    // 第146回は短歌。元の全角スペース4か所はすべて「全角スペース＋改行」
    expect(text(146)).toBe('この里に　\n手まりつきつつ　\n子供らと　\n遊ぶ春日は　\n暮れずともよし');
    expect(text(146)?.match(/　\n/g)).toHaveLength(4);
    expect(text(146)?.match(/[^　]\n/g)).toBeNull();
    expect(
      [128, 129, 130, 137, 142, 144, 147, 149].filter((id) => text(id)?.includes('\n')),
    ).toEqual([]);
    // 上の8回以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 121 && q.id <= 150 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([128, 129, 130, 137, 142, 144, 147, 149]);
  });

  it('改行の入れ方の確認（第151〜180回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    // 第153回は「成果と」の後で改行（第64回と同じく助詞を前の行に残す）
    expect(text(153)).toBe('天然痘の根絶こそ、\nこの方法の最後の成果と\nなるに違いない');
    expect(text(156)).toBe('教育の事、\n天下にこれより\n偉なるは無し');
    expect(text(179)).toBe('どこかへたどり着くための\n第一歩は、今いる場所に\nとどまらないと\n決めることだ');
    // 全角スペースで区切られた回は、全角スペースを残してその後ろで改行（スペースのない改行はない）
    expect(text(155)).toBe('僕の前に道はない　\n僕の後ろに道は出来る');
    expect(text(167)).toBe('晴れてよし　\n曇りてもよし　\n富士の山　\nもとの姿は　\n変わらざりけり');
    expect(text(174)).toBe('人は人　\n吾はわれ也　\nとにかくに　\n吾行く道を　\n吾は行くなり');
    expect(text(175)).toBe('草を褥に木の根を枕　\n花を恋して五十年');
    for (const [id, spaces] of [
      [155, 1],
      [167, 4],
      [174, 4],
      [175, 1],
    ] as const) {
      expect(text(id)?.match(/　\n/g)).toHaveLength(spaces);
      expect(text(id)?.match(/[^　]\n/g)).toBeNull();
    }
    // 上の6回以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 151 && q.id <= 180 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([152, 157, 164, 165, 166, 180]);
  });

  it('改行の入れ方の確認（第181〜210回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    expect(text(188)).toBe('感謝の心は、\n最大の美徳である\nだけでなく、\nすべての美徳の親である');
    expect(text(199)).toBe('悲観主義は\n気分によるものであり、\n楽観主義は\n意志によるものである');
    expect(text(200)).toBe('人は時に、\n探していないものを\n見つける');
    // 第201回は前後半の形をそろえて4行（「何を」「何が」の後で改行）
    expect(text(201)).toBe(
      '国があなたのために何を\nしてくれるかではなく、\nあなたが国のために何が\nできるかを問うてほしい',
    );
    expect(text(204)).toBe('大丈夫、\n心配するな、\nなんとかなる');
    // 第209回は「作業着を着た」の後で改行（「チャンスにすぎない」をひとまとまりに）
    expect(text(209)).toBe('問題とは、\n作業着を着た\nチャンスにすぎない');
    // 第181〜210回はどの行も12文字まで
    expect(tooLongLineIds(181, 210)).toEqual([]);
    // 12文字以内の9回（第195回は11文字の対句だが改行しない）以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 181 && q.id <= 210 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([182, 183, 186, 192, 195, 196, 202, 203, 205]);
  });

  it('改行の入れ方の確認（第211〜240回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    expect(text(216)).toBe('長い道のりでした。\nこの間に\n孫が5人できました');
    // 第218回は「人生を」の後で改行（「最もよく味わった」をひとまとまりに）
    expect(text(218)).toBe(
      '最もよく生きた人とは、\n最も長く生きた人\nではなく、\n人生を\n最もよく味わった人だ',
    );
    expect(text(221)).toBe('暮しが仕事　\n仕事が暮し');
    // 第233回は「〜があり、」ごとに1行
    expect(text(233)).toBe(
      '事を成就するには、\n志があり、\n忍耐があり、\n勇気があり、\n失敗があり、\nその後に成就がある',
    );
    // 第238回は全角スペースごとに改行し、14文字の最後の句だけさらに分けた
    expect(text(238)).toBe(
      'この明るさのなかへ　\nひとつの素朴な琴をおけば　\n秋の美しさに耐えかねて　\n琴はしずかに\n鳴りいだすだろう',
    );
    expect(text(240)).toBe('憂きことの　\nなおこの上に　\n積もれかし　\n限りある身の　\n力ためさん');
    // 第211〜240回はどの行も12文字まで（行末の全角スペースは数えない）
    expect(tooLongLineIds(211, 240)).toEqual([]);
    // 12文字以内の5回（第234回は12文字の対句だが改行しない）以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 211 && q.id <= 240 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([222, 224, 226, 229, 234]);
  });

  it('改行の入れ方の確認（第241〜270回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    // 第242回は「工業の独立を」の後で改行（「工業の独立」をひとまとまりに）
    expect(text(242)).toBe('日本の真の工業の独立を\n図らんとすれば、\nこの迫力を\n養わなければならない');
    expect(text(251)).toBe('人の巧を取って\n我が拙を捨て、\n人の長を取って\n我が短を補う');
    expect(text(257)).toBe('人生で\nいちばん良い部分は、\n働き、何かを\n生み出している部分だ');
    // 第264回は「勇なるかな」をくり返しごとに1行
    expect(text(264)).toBe('勇なるかな\n勇なるかな、\n勇にあらずして\n何をもって行わんや');
    expect(text(267)).toBe('やってみせ、\n言って聞かせて、\nさせてみせ、\nほめてやらねば、\n人は動かじ');
    // 第241〜270回はどの行も12文字まで
    expect(tooLongLineIds(241, 270)).toEqual([]);
    // 12文字以内の7回（第259回は12文字だが改行しない）以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 241 && q.id <= 270 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([245, 247, 253, 259, 261, 265, 266]);
  });

  it('改行の入れ方の確認（第271〜300回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    // 第278回は前後半の形をそろえて4行（「驚け」を1行に）
    expect(text(278)).toBe('枯れ木に花咲くを\n驚くより、\n生木に花咲くを\n驚け');
    // 第282回は「まれであると同時に難しい」がちょうど12文字なので2行
    expect(text(282)).toBe('すぐれたものはすべて、\nまれであると同時に難しい');
    // 第287回はどこで切っても12文字を超えるため6行
    expect(text(287)).toBe(
      '何かを始めることは\n易しいが、\nそれを継続することは\n難しい。\n成功させることは\nなお難しい',
    );
    expect(text(288)).toBe(
      '人生は\nトランプのようなものだ。\n配られた手札は\n決まっているが、\nどう使うかは自由だ',
    );
    // 第292回は3行（「働くこと、懸命に、」「そして、さらに働くこと」をひとまとまりに）
    expect(text(292)).toBe('働くこと、懸命に、\n頭を使って働くこと。\nそして、さらに働くこと');
    // 第271〜300回はどの行も12文字まで
    expect(tooLongLineIds(271, 300)).toEqual([]);
    // 12文字以内の3回（第280回は11文字だが改行しない）以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 271 && q.id <= 300 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([275, 280, 299]);
  });

  it('改行の入れ方の確認（第301〜330回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    expect(text(304)).toBe('人は誰でも、望むなら、\n自分の脳の彫刻家になれる');
    expect(text(305)).toBe('時間は私たちが\n最も欲しがるものだが、\n最も下手に使っている\nものでもある');
    expect(text(313)).toBe('インスピレーションは、\n怠け者を訪ねたがらない\n客である');
    expect(text(315)).toBe(
      '健康で、借金がなく、\n良心にやましい\nところのない人の幸福に、\n何を付け加えられるだろう',
    );
    // 第318回は「誤った判断から生まれる」をひとまとまりに
    expect(text(318)).toBe('判断力は経験から生まれ、\n経験は\n誤った判断から生まれる');
    expect(text(319)).toBe('天才とは、忍耐する力が\nひときわ大きいことに\nほかならない');
    expect(text(327)).toBe(
      'まず必要なことから\n始めなさい。\n次にできることを。\nすると、いつの間にか\n不可能なことをしている',
    );
    // 第301〜330回はどの行も12文字まで
    expect(tooLongLineIds(301, 330)).toEqual([]);
    // 12文字以内の4回（第324回は11文字だが改行しない）以外はすべて改行を入れた
    expect(
      allQuotes
        .filter((q) => q.id >= 301 && q.id <= 330 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([312, 317, 320, 324]);
  });

  it('改行の入れ方の確認（第331〜365回）', () => {
    const text = (id: number) => allQuotes.find((q) => q.id === id)?.text;
    expect(text(343)).toBe('私たちはみな同じ空の下に\n生きているが、\n同じ地平線を\n持っているわけではない');
    expect(text(350)).toBe('誰もが世界を\n変えたいと考えるが、\n自分を変えようとは\n考えない');
    // 第354回・第365回の俳句は5・7・5で3行
    expect(text(354)).toBe('菜の花や\n月は東に\n日は西に');
    expect(text(365)).toBe('去年今年\n貫く棒の\n如きもの');
    expect(text(351)).toBe('真の文明は\n山を荒らさず、\n川を荒らさず、\n村を破らず、\n人を殺さざるべし');
    // 第363回は短歌。5・7・5・7・7の句ごとに1行（上の句の終わりの全角スペースは残す）
    expect(text(363)).toBe('年々に\nわが悲しみは\n深くして　\nいよよ華やぐ\nいのちなりけり');
    expect(text(364)).toBe('顔をいつも太陽のほうへ\n向けていなさい。\nそうすれば\n影は後ろに落ちる');
    // 第331〜365回はどの行も12文字まで（行末の全角スペースは数えない）
    expect(tooLongLineIds(331, 365)).toEqual([]);
    // 12文字以内の4回以外はすべて改行を入れた（第354回・第365回の俳句は12文字だが5・7・5で改行）
    expect(
      allQuotes
        .filter((q) => q.id >= 331 && q.id <= 365 && !q.text.includes('\n'))
        .map((q) => q.id),
    ).toEqual([337, 347, 356, 362]);
  });

  it('関連することわざは全件で重なっていない（空白・句読点の違いは同じとみなす）', () => {
    const norm = (s: string) => s.replace(/[\s　、。・「」]/g, '');
    const firstId = new Map<string, number>();
    const dups: string[] = [];
    for (const q of allQuotes) {
      const key = norm(q.proverb);
      const prev = firstId.get(key);
      if (prev !== undefined) dups.push(`第${q.id}回＝第${prev}回（${q.proverb}）`);
      else firstId.set(key, q.id);
    }
    expect(dups).toEqual([]);
  });

  it('意味・たとえばはすべて入っている', () => {
    for (const q of allQuotes) {
      expect(q.meaning).not.toBe('');
      expect(q.example).not.toBe('');
    }
  });

  it('以前のサンプル3件は第1・3・10回', () => {
    expect(allQuotes[0]?.text).toBe('過ちて改めざる、是を過ちと謂う');
    expect(allQuotes[2]?.text).toBe('千日の稽古を鍛とし、万日の稽古を錬とす');
    expect(allQuotes[9]?.text).toBe('天は人の上に人を造らず人の下に人を造らずと云えり');
  });

  it('video_url は id:1 のみ', () => {
    expect(allQuotes.filter((q) => q.video_url).map((q) => q.id)).toEqual([1]);
  });
});

describe('配信対象の status', () => {
  it('本番は「公開」のみ、開発中は「下書き」「確認済み」も含めてすべて', () => {
    expect(deliverableStatuses(false)).toEqual(['公開']);
    expect(deliverableStatuses(true)).toEqual(['下書き', '確認済み', '公開']);
  });

  it('365件すべて「公開」なので、本番ビルドでも365件すべてが配信対象になる', () => {
    expect(allQuotes.filter((q) => q.status !== '公開').map((q) => q.id)).toEqual([]);
    const ids = Array.from({ length: 365 }, (_, i) => i + 1);
    expect(getDeliverableQuotes(false).map((q) => q.id)).toEqual(ids);
    expect(getDeliverableQuotes(true).map((q) => q.id)).toEqual(ids);
  });

  it('本番ビルドで、2027年の365日に365件が1日1件ずつ順番に配信される', () => {
    const quotes = getDeliverableQuotes(false);
    const delivered = Array.from({ length: 365 }, (_, i) => {
      const noon = new Date(Date.UTC(2027, 0, 1 + i, 3));
      return getTodayEntry(quotes, noon)?.item.id;
    });
    expect(delivered).toEqual(quotes.map((q) => q.id));
  });
});

describe('parseQuotes', () => {
  const base = allQuotes[0]!;

  it('不正な verification は例外にする', () => {
    expect(() => parseQuotes([{ ...base, verification: '不明' }])).toThrow('verification');
  });

  it('id が連番でなければ例外にする', () => {
    expect(() => parseQuotes([{ ...base, id: 2 }])).toThrow('連番');
  });

  it('meaning・example が空・未設定なら例外にする', () => {
    expect(() => parseQuotes([{ ...base, meaning: '' }])).toThrow('meaning');
    const { example: _example, ...noExample } = base;
    expect(() => parseQuotes([noExample])).toThrow('example');
  });

  it('review_note は任意（なくてもよい）。文字列以外は例外にする', () => {
    const { review_note: _note, ...noNote } = base;
    expect(parseQuotes([noNote])).toHaveLength(1);
    expect(() => parseQuotes([{ ...base, review_note: 1 }])).toThrow('review_note');
  });
});
