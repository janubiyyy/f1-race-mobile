import { NavigationContainer } from "@react-navigation/native";
import React from "react";
import "react-native-gesture-handler";
import BottomTabs from "./src/navigation/BottomTabs";
import { RaceProvider } from "./src/race/RaceContext";

export default function App() {
  return (
    <RaceProvider>
      <NavigationContainer>
        <BottomTabs />
      </NavigationContainer>
    </RaceProvider>
  );
}
