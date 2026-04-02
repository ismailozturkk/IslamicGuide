import re

filepath = r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\(tabs)\SettingScreen.tsx"

with open(filepath, 'r', encoding='utf-8') as f:
    text = f.read()

# Make styles dynamic
text = text.replace("const styles = StyleSheet.create({", "const getStyles = (theme: any) => StyleSheet.create({")
text = text.replace("const SettingScreen = () => {", "const SettingScreen = () => {\n  const theme = useTheme();\n  const styles = getStyles(theme);")

# Replace colors in styles object
text = text.replace('backgroundColor: "#0F172A"', 'backgroundColor: theme.ui.level1 as any')
text = text.replace('backgroundColor: "#1E293B"', 'backgroundColor: theme.ui.level2 as any')
text = text.replace('borderColor: "#334155"', 'borderColor: theme.ui.level3 as any')
text = text.replace('backgroundColor: "#334155"', 'backgroundColor: theme.ui.level3 as any')
text = text.replace('borderColor: "#475569"', 'borderColor: theme.ui.level4 as any')
text = text.replace('backgroundColor: "#1e293b"', 'backgroundColor: theme.ui.level2 as any')
text = text.replace('borderColor: "#10b981"', 'borderColor: theme.success as any')
text = text.replace('color: "white"', 'color: theme.text.level1')
text = text.replace('color: "#fff"', 'color: theme.text.level1')
text = text.replace('color: "#ffffff"', 'color: theme.text.level1')
text = text.replace('color: "#94a3b8"', 'color: theme.text.level3')
text = text.replace('color: "#64748b"', 'color: theme.text.level3')

# Replace inline strings in JSX
text = text.replace('color="#84b5ffff"', 'color={theme.accent}')
text = text.replace('color="#10b981"', 'color={theme.success}')
text = text.replace('color: "#10b981"', 'color: theme.success')
text = text.replace('color: "#ffffffff"', 'color: theme.text.level1')
text = text.replace('color: "#94a3b8"', 'color: theme.text.level3')
text = text.replace('color: "#64748b"', 'color: theme.text.level3')
text = text.replace('color: "#fff"', 'color: theme.text.level1')
text = text.replace('color: "#ffffff"', 'color: theme.text.level1')
text = text.replace('backgroundColor: `${theme.success}33`', 'backgroundColor: `${theme.success}33` as any')
text = text.replace('backgroundColor: `${theme.ui.level4}80`', 'backgroundColor: `${theme.ui.level4}80` as any')

# Write back
with open(filepath, 'w', encoding='utf-8') as f:
    f.write(text)

print("Theme colors updated in SettingScreen")
