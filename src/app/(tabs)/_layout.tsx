import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';

import { colors, fonts } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** 選択中は塗りアイコン＋選択色、それ以外は線アイコン＋補助文字色（tabBar*TintColor と同じ色） */
function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({ focused, size }: { focused: boolean; size: number }) {
    return (
      <Ionicons
        name={focused ? active : inactive}
        color={focused ? colors.selected : colors.subText}
        size={size}
      />
    );
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.selected,
        tabBarInactiveTintColor: colors.subText,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        // Noto Sans JP は上下の余白（ascent/descent）が大きく、そのままだと標準の高さ 49dp のタブで
        // ラベルの下が切れる（moto G31 で確認）。行の高さを詰め、Android の追加余白も外す
        tabBarLabelStyle: {
          fontFamily: fonts.sans,
          fontSize: 11,
          lineHeight: 14,
          includeFontPadding: false,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: '今日', tabBarIcon: tabIcon('sunny', 'sunny-outline') }}
      />
      <Tabs.Screen
        name="list"
        options={{ title: '一覧', tabBarIcon: tabIcon('list', 'list-outline') }}
      />
      <Tabs.Screen
        name="mood"
        options={{ title: '気分から', tabBarIcon: tabIcon('happy', 'happy-outline') }}
      />
      <Tabs.Screen
        name="favorites"
        options={{ title: 'お気に入り', tabBarIcon: tabIcon('heart', 'heart-outline') }}
      />
    </Tabs>
  );
}
