/**
 * Jest 用の react-native-youtube-iframe（WebView なし）。
 * テストから fireEvent(el, 'error', 'embed_not_allowed') で再生失敗を起こせる。
 */
import { View } from 'react-native';

type Props = { onError?: (e: string) => void; [key: string]: unknown };

export default function YoutubePlayer({ onError, ...rest }: Props) {
  return <View testID="youtube-player" {...rest} {...({ onError } as object)} />;
}
