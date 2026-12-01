import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../theme';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { firebaseConfigured } from '../config/env';
import HomeScreen from '../screens/HomeScreen';
import { LearnScreen, CourseScreen, LessonScreen, ProjectsScreen, ProjectScreen } from '../screens/LearnScreens';
import { ChatsScreen, ChatScreen } from '../screens/ChatScreens';
import { ToolsScreen, AreaScreen, DistanceScreen, CoordScreen, GpsScreen, MapScreen } from '../screens/ToolScreens';
import { AccountScreen, SettingsScreen, SavedScreen, SubscriptionScreen, LegalScreen } from '../screens/AccountScreens';
import AuthScreen from '../screens/AuthScreen';
import { AdminScreen, AdminListScreen, AdminEditScreen, AdminUsersScreen, AdminReportsScreen } from '../screens/AdminScreens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function Tabs() {
  const { c } = useTheme(); const { t } = useI18n();
  const icon: Record<string, any> = { Home: 'home', Learn: 'school', Ask: 'chatbubbles', Tools: 'construct', Account: 'person' };
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.sub,
      tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border, height: 62, paddingBottom: 6 },
      tabBarLabelStyle: { fontFamily: 'Cairo_700Bold', fontSize: 11 },
      tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? icon[route.name] : `${icon[route.name]}-outline`} size={size} color={color} />,
    })}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('home') }} />
      <Tab.Screen name="Learn" component={LearnScreen} options={{ title: t('learn') }} />
      <Tab.Screen name="Ask" component={ChatsScreen} options={{ title: t('ask') }} />
      <Tab.Screen name="Tools" component={ToolsScreen} options={{ title: t('tools') }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: t('account') }} />
    </Tab.Navigator>
  );
}

export default function Nav() {
  const { isDark, c } = useTheme(); const { user, ready } = useAuth();
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}><ActivityIndicator color={c.accent} size="large" /></View>;
  const needAuth = firebaseConfigured && !user;
  const base = isDark ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer theme={{ ...base, colors: { ...base.colors, background: c.bg, card: c.card, text: c.text, border: c.border, primary: c.accent } }}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {needAuth ? <Stack.Screen name="Auth" component={AuthScreen} /> : (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="Course" component={CourseScreen} />
            <Stack.Screen name="Lesson" component={LessonScreen} />
            <Stack.Screen name="Projects" component={ProjectsScreen} />
            <Stack.Screen name="Project" component={ProjectScreen} />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen name="Area" component={AreaScreen} />
            <Stack.Screen name="Distance" component={DistanceScreen} />
            <Stack.Screen name="Coord" component={CoordScreen} />
            <Stack.Screen name="Gps" component={GpsScreen} />
            <Stack.Screen name="Map" component={MapScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="Saved" component={SavedScreen} />
            <Stack.Screen name="Subscription" component={SubscriptionScreen} />
            <Stack.Screen name="Legal" component={LegalScreen} />
            <Stack.Screen name="Auth" component={AuthScreen} />
            <Stack.Screen name="Admin" component={AdminScreen} />
            <Stack.Screen name="AdminList" component={AdminListScreen} />
            <Stack.Screen name="AdminEdit" component={AdminEditScreen} />
            <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
            <Stack.Screen name="AdminReports" component={AdminReportsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
