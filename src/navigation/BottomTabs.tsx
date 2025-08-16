import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import React from "react";
import DragDropScreen from "../screens/DragDropScreen";
import RaceScreen from "../screens/RaceScreen";
import ResultsScreen from "../screens/ResultsScreen";

export type TabsParamList = {
  Race: undefined;
  Results: undefined;
  DragDrop: undefined;
};

const Tab = createBottomTabNavigator<TabsParamList>();

export default function BottomTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerTitleAlign: "center" }}>
      <Tab.Screen
        name="Race"
        component={RaceScreen}
        options={{ title: "F1 Race" }}
      />
      <Tab.Screen
        name="Results"
        component={ResultsScreen}
        options={{ title: "Results" }}
      />
      <Tab.Screen
        name="DragDrop"
        component={DragDropScreen}
        options={{ title: "Container" }}
      />
    </Tab.Navigator>
  );
}
