import re

filepath = r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\screens\Main\MosqueFinder\MosqueFinder.tsx"
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add useTheme import if missing
if "useTheme" not in content:
    content = content.replace('import React', 'import { useTheme } from "@/hooks/useTheme";\nimport React')

# Remove hardcoded color constants
content = re.sub(r'const PRIMARY_BLUE = "#0F172A";\n?const SECONDARY_BLUE = "#1d2c50";\n?const ICON_GREEN = "#31d4a3";\n?', '', content)

# Replace constants globally with theme equivalents
content = content.replace("PRIMARY_BLUE", "theme.ui.level1")
content = content.replace("SECONDARY_BLUE", "theme.ui.level2")
content = content.replace("ICON_GREEN", "theme.success")

# Convert styles to getStyles (injecting useTheme)
content = content.replace("const styles = StyleSheet.create({", "const getStyles = (theme: any) => StyleSheet.create({")

# Inject theme to MosqueMarker and MosqueFinder component
content = content.replace("const MosqueMarker = () => (", "const MosqueMarker = ({theme}: any) => {\n  const styles = getStyles(theme);\n  return (")
content = content.replace("    <View style={styles.markerTail} />\n  </View>\n);", "    <View style={styles.markerTail} />\n  </View>\n  );\n};")

content = content.replace("export default function MosqueFinder() {", "export default function MosqueFinder() {\n  const theme = useTheme();\n  const styles = getStyles(theme);")
content = content.replace("<MosqueMarker />", "<MosqueMarker theme={theme} />")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
print("MosqueFinder updated to use dynamic theme")
