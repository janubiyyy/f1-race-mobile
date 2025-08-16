import { Slot } from "expo-router";
import React from "react";
import { RaceProvider } from "../src/race/RaceContext";

export default function RootLayout() {
  return (
    <RaceProvider>
      <Slot />
    </RaceProvider>
  );
}
