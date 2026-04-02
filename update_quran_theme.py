import re

filepath = r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\screens\Main\QuranGuide.tsx"

with open(filepath, 'r', encoding='utf-8') as f:
    text = f.read()

# Add import if missing
if "useTheme" not in text:
    text = text.replace('import { router } from "expo-router";', 'import { router } from "expo-router";\nimport { useTheme } from "@/hooks/useTheme";')

# Inject theme
text = text.replace('const QuranGuide = () => {\n  const veri = QuranProvision;', 'const QuranGuide = () => {\n  const theme = useTheme();\n  const veri = QuranProvision;')

# Styles and text colors replacements
text = text.replace('backgroundColor: "#0F172A"', 'backgroundColor: theme.ui.level1 as any')
text = text.replace('color="#ffffffff"', 'color={theme.accent}')
re_color_white = re.compile(r'color:\s*"white"')
text = re_color_white.sub('color: theme.text.level1', text)
text = text.replace('color="#ff5e5eff"', 'color={theme.accent}')
text = text.replace('backgroundColor: "#1e293b"', 'backgroundColor: theme.ui.level2 as any')
text = text.replace('borderColor: "#334155"', 'borderColor: theme.ui.level3 as any')

# Replace the specific success badge background "#113A3A"
text = text.replace('backgroundColor: "#113A3A"', 'backgroundColor: `${theme.success}33` as any')
# Replace green text colors "#34D399"
text = text.replace('color: "#34D399"', 'color: theme.success')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(text)

print("Theme colors updated in QuranGuide.tsx")
