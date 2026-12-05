/**
 * 「こんな時に」タグ（気分）のマスター。タグはここだけで管理する。
 * quotes.json の mood_tags はこの一覧の値だけを使うこと（テストで検出する）。
 */
export const MOOD_TAG_GROUPS = [
  {
    title: '仕事・人生で迷った時',
    tags: [
      '決断できない時',
      '進路・転職に迷う時',
      '独立・起業を考える時',
      '部下・チームに悩む時',
      'お金・仕事に悩む時',
      '挑戦する前',
    ],
  },
  {
    title: '心が疲れた時',
    tags: [
      '失敗した時',
      '落ち込んだ時',
      '人間関係に悩む時',
      '疲れた時',
      '元気を出したい時',
      'ひと息つきたい時',
    ],
  },
] as const;

export type MoodTag = (typeof MOOD_TAG_GROUPS)[number]['tags'][number];

export const MOOD_TAGS: readonly MoodTag[] = MOOD_TAG_GROUPS.flatMap((g) => [...g.tags]);

export function isMoodTag(value: string): value is MoodTag {
  return (MOOD_TAGS as readonly string[]).includes(value);
}

/** マスターにない mood_tags を探す（quote の id と値の組）。データ確認用 */
export function findUnknownMoodTags(
  quotes: readonly { id: number; mood_tags: readonly string[] }[],
): { id: number; tag: string }[] {
  return quotes.flatMap((q) =>
    q.mood_tags.filter((t) => !isMoodTag(t)).map((tag) => ({ id: q.id, tag })),
  );
}
