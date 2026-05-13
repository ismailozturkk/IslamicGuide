import React from "react";
import { QuranProvider } from "./QuranContext";
import { RemindersProvider } from "./RemindersContext";
import { SettingsProvider } from "./SettingsContext";
import { UserContentProvider } from "./UserContentContext";
import { WorshipProvider } from "./WorshipContext";

export const AppProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <SettingsProvider>
      <UserContentProvider>
        <QuranProvider>
          <WorshipProvider>
            <RemindersProvider>{children}</RemindersProvider>
          </WorshipProvider>
        </QuranProvider>
      </UserContentProvider>
    </SettingsProvider>
  );
};
