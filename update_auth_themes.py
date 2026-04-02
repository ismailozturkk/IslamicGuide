import re

files = [
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\(auth)\LoginScreen.tsx",
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\(auth)\RegisterScreen.tsx",
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\(auth)\ForgotPaswordScreen.tsx",
]

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        text = f.read()

    # Add hook import if needed
    if "useTheme" not in text:
        text = text.replace('import React,', 'import { useTheme } from "@/hooks/useTheme";\nimport React,')
        if filepath.endswith("ForgotPaswordScreen.tsx"):
            text = text.replace('import React,', 'import { useTheme } from "@/hooks/useTheme";\nimport React,')

    # Add hook inside component
    if "const LoginScreen = () => {" in text:
        text = text.replace("const LoginScreen = () => {", "const LoginScreen = () => {\n  const theme = useTheme();")
    if "const RegisterScreen = () => {" in text:
        text = text.replace("const RegisterScreen = () => {", "const RegisterScreen = () => {\n  const theme = useTheme();")
    if "const ForgotPaswordScreen = () => {" in text:
        text = text.replace("const ForgotPaswordScreen = () => {", "const ForgotPaswordScreen = () => {\n  const theme = useTheme();")

    # The colors replacements
    text = text.replace('backgroundColor: "#0F172A"', 'backgroundColor: theme.ui.level1 as any')
    text = text.replace('backgroundColor: "#1d2c4e"', 'backgroundColor: theme.ui.level3 as any')
    text = text.replace('color: "#3e5791"', 'color: theme.accent')
    text = text.replace('placeholderTextColor={"#3e5791"}', 'placeholderTextColor={theme.accent}')
    text = text.replace('borderColor: "#3e5791"', 'borderColor: theme.accent as any')
    text = text.replace('color={"#3e5791"}', 'color={theme.accent}')
    text = text.replace('color: "#ffffff"', 'color: theme.text.level1')
    text = text.replace('color: "white"', 'color: theme.text.level1')
    
    # Specifics for RegisterScreen.tsx conditional border color
    text = text.replace(' === ""\n                ? "#3e5791"', ' === ""\n                ? theme.accent')
    text = text.replace(' === password\n                  ? "#a8ff96"', ' === password\n                  ? theme.success as any')
    text = text.replace(' : "#ff0000"', ' : theme.error as any')

    # Checkbox logic in LoginScreen
    text = text.replace('isChecked ? "#3e5791" : undefined', 'isChecked ? theme.accent : undefined')

    # Fix TS expected 0 arguments
    text = text.replace('handleSignUp(email, password)', 'handleSignUp()')

    # Extra forgot password styling to match others
    if "ForgotPaswordScreen" in filepath:
        text = text.replace('padding: 20, flex: 1, justifyContent: "center"', 'padding: 20, flex: 1, justifyContent: "center", backgroundColor: theme.ui.level1 as any')
        text = text.replace('borderWidth: 1,\n          padding: 10,', 'borderWidth: 1,\n          borderColor: theme.accent as any,\n          padding: 10,')

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(text)

for file in files:
    process_file(file)

print("Auth Themes updated!")
