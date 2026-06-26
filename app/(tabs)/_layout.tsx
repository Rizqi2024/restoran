import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { palette } from "../../components/ui-kit";
 
export default function TabsLayout() { 
  return ( 
    <Tabs 
      screenOptions={{ 
        headerShown: false, 
        tabBarActiveTintColor: palette.onPrimary,
        tabBarInactiveTintColor: palette.muted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "800",
        },
        tabBarItemStyle: {
          borderRadius: 999,
          marginVertical: 8,
        },
        tabBarActiveBackgroundColor: palette.goldDark,
        tabBarStyle: { 
          backgroundColor: "rgba(32, 32, 31, 0.96)",
          borderTopColor: palette.border,
          height: 72,
          paddingHorizontal: 10,
          paddingTop: 8,
        }, 
      }} 
    > 
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="silverware-fork-knife" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="menu"
        options={{
          title: "Menu",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="food-variant" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="pemesanan"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="basket-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="laporan"
        options={{
          title: "Reports",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="receipt-text-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs> 
  ); 
}
