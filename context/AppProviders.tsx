import React from "react";
import { AuthProvider } from "./AuthContext";
import { CustomThemesProvider } from "./CustomThemesContext";
import { QuranAudioPlayerProvider } from "./QuranAudioPlayerContext";
import { QuranProvider } from "./QuranContext";
import { RemindersProvider } from "./RemindersContext";
import { SettingsProvider } from "./SettingsContext";
import { UserContentProvider } from "./UserContentContext";
import { WorshipProvider } from "./WorshipContext";

export const AppProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <CustomThemesProvider>
          <UserContentProvider>
            <QuranProvider>
              <QuranAudioPlayerProvider>
                <WorshipProvider>
                  <RemindersProvider>{children}</RemindersProvider>
                </WorshipProvider>
              </QuranAudioPlayerProvider>
            </QuranProvider>
          </UserContentProvider>
        </CustomThemesProvider>
      </SettingsProvider>
    </AuthProvider>
  );
};
