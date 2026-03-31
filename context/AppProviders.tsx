import React from "react";
import { QuranProvider } from "./QuranContext";
import { SettingsProvider } from "./SettingsContext";
import { UserContentProvider } from "./UserContentContext";
import { WorshipProvider } from "./WorshipContext";

export const AppProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <SettingsProvider>
      <UserContentProvider>
        <QuranProvider>
          <WorshipProvider>{children}</WorshipProvider>
        </QuranProvider>
      </UserContentProvider>
    </SettingsProvider>
  );
};
