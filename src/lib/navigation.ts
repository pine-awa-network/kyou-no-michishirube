import { router } from 'expo-router';

import type { PersonCategory } from '../types';

/** その回の詳細画面を開く。date（"YYYY-MM-DD"）は一覧から開いたときの配信日 */
export function openEpisode(episode: number, date?: string) {
  router.push({
    pathname: '/episode/[episode]',
    params: date ? { episode: String(episode), date } : { episode: String(episode) },
  });
}

/** 気分のタグ別一覧を開く */
export function openMoodTag(tag: string) {
  router.push({ pathname: '/tag/[tag]', params: { tag } });
}

/** 過去の月の一覧を開く。month は "YYYY-MM" */
export function openArchiveMonth(month: string, category: PersonCategory | null) {
  router.push({
    pathname: '/archive/[month]',
    params: category ? { month, category } : { month },
  });
}
