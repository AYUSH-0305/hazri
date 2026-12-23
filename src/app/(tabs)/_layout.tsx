import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Touchable } from '@/components/touchable';
import { Txt } from '@/components/txt';
import { useTheme } from '@/theme/use-theme';

const TABS: readonly { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Today', icon: 'today' },
  { name: 'subjects', title: 'Subjects', icon: 'subjects' },
  { name: 'planner', title: 'Planner', icon: 'planner' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
];

export default function TabLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: (props) => <Touchable {...props} ring="inside" />,
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingTop: 6,
          backgroundColor: theme.page,
          borderTopColor: theme.rule,
        },
      }}
    >
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused }) => (
              <Icon name={icon} color={focused ? theme.ink : theme.inkSoft} />
            ),
            tabBarLabel: ({ focused }) => (
              <Txt
                variant="small"
                color={focused ? 'ink' : 'inkSoft'}
                maxFontSizeMultiplier={1.3}
                style={focused && { fontWeight: '700', textDecorationLine: 'underline' }}
              >
                {title}
              </Txt>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
